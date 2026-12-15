import hashlib
import json
import os
import re
from dataclasses import dataclass, field
from pathlib import Path

import httpx

from .config import BASE_DIR, DATA_DIR
from .crypto import ENVIRONMENT as CRYPTO_ENVIRONMENT
from .crypto import (
    decrypt_str,
    encrypt_str,
    get_encryption_key,
    is_encryption_key_configured,
)
from .providers import DEFAULT_BASE_URLS, SUPPORTED_PROVIDERS
from .schemas import ModelInfo

MODELS_FILE = Path(
    os.getenv("KRYOMRAG_MODELS_FILE", BASE_DIR / "models.json")
)
ACTIVE_MODEL_FILE = DATA_DIR / "active_model.json"


@dataclass(frozen=True)
class ModelEntry:
    id: str
    provider: str
    model_name: str
    base_url: str | None
    is_local: bool
    api_key_env: str | None = None
    api_key: str | None = field(default=None, repr=False)


def _slug(value: str) -> str:
    slug = re.sub(r"[^a-z0-9]+", "-", value.lower()).strip("-")

    return slug or "model"


def _stable_id(provider: str, model_name: str, base_url: str | None) -> str:
    digest = hashlib.sha1(
        f"{provider}|{model_name}|{base_url or ''}".encode()
    ).hexdigest()[:8]

    return f"{_slug(provider)}-{_slug(model_name)}-{digest}"


def _entry_from_raw(raw: dict[str, object]) -> ModelEntry | None:
    provider = str(raw.get("provider") or "").strip().lower()
    model_name = str(raw.get("model_name") or "").strip()

    if not provider or not model_name or provider not in SUPPORTED_PROVIDERS:
        return None

    raw_base_url = raw.get("base_url")
    base_url = (
        str(raw_base_url).strip().rstrip("/")
        if raw_base_url
        else DEFAULT_BASE_URLS.get(provider)
    )
    raw_key_env = raw.get("api_key_env")
    api_key_env = str(raw_key_env).strip() if raw_key_env else None
    raw_encrypted_key = raw.get("api_key_encrypted")
    encrypted_key = (
        decrypt_str(str(raw_encrypted_key))
        if raw_encrypted_key
        else None
    )
    raw_key = raw.get("api_key")
    legacy_key = str(raw_key).strip() if raw_key else None
    api_key = encrypted_key or legacy_key or (
        os.getenv(api_key_env) if api_key_env else None
    )
    is_local = bool(raw.get("is_local", provider == "ollama"))

    return ModelEntry(
        id=_stable_id(provider, model_name, base_url),
        provider=provider,
        model_name=model_name,
        base_url=base_url,
        is_local=is_local,
        api_key_env=api_key_env,
        api_key=api_key,
    )


def _migrate_plaintext_api_keys(
    entries: list[dict[str, object]],
) -> list[dict[str, object]]:
    changed = False

    for entry in entries:
        plaintext = entry.pop("api_key", None)

        if not plaintext:
            continue

        if entry.get("api_key_encrypted"):
            changed = True
            continue

        if not is_encryption_key_configured():
            if CRYPTO_ENVIRONMENT != "development":
                get_encryption_key()

            entry["api_key"] = plaintext
            print(
                "WARNING: plaintext provider key found, but "
                "ENCRYPTION_KEY is not configured; leaving it unchanged.",
                flush=True,
            )
            continue

        entry["api_key_encrypted"] = encrypt_str(str(plaintext))
        changed = True

    if changed:
        MODELS_FILE.write_text(
            json.dumps(entries, indent=2),
            encoding="utf-8",
        )

        try:
            MODELS_FILE.chmod(0o600)
        except OSError:
            pass

    return entries


def _read_raw_models() -> list[dict[str, object]]:
    if not MODELS_FILE.exists():
        return []

    try:
        parsed = json.loads(MODELS_FILE.read_text(encoding="utf-8"))
    except (OSError, json.JSONDecodeError):
        return []

    if not isinstance(parsed, list):
        return []

    return _migrate_plaintext_api_keys(
        [item for item in parsed if isinstance(item, dict)]
    )


def _load_file_entries() -> list[ModelEntry]:
    entries: list[ModelEntry] = []

    for raw in _read_raw_models():
        entry = _entry_from_raw(raw)

        if entry:
            entries.append(entry)

    return entries


def _load_env_entries() -> list[ModelEntry]:
    specs = [
        ("openai", "OPENAI_API_KEY", "OPENAI_MODEL", "OPENAI_BASE_URL", "gpt-4o-mini"),
        (
            "anthropic",
            "ANTHROPIC_API_KEY",
            "ANTHROPIC_MODEL",
            "ANTHROPIC_BASE_URL",
            "claude-3-5-sonnet-latest",
        ),
        (
            "gemini",
            "GEMINI_API_KEY",
            "GEMINI_MODEL",
            "GEMINI_BASE_URL",
            "gemini-1.5-flash",
        ),
        (
            "deepseek",
            "DEEPSEEK_API_KEY",
            "DEEPSEEK_MODEL",
            "DEEPSEEK_BASE_URL",
            "deepseek-chat",
        ),
        (
            "groq",
            "GROQ_API_KEY",
            "GROQ_MODEL",
            "GROQ_BASE_URL",
            "llama-3.1-8b-instant",
        ),
        (
            "mistral",
            "MISTRAL_API_KEY",
            "MISTRAL_MODEL",
            "MISTRAL_BASE_URL",
            "mistral-small-latest",
        ),
    ]
    entries: list[ModelEntry] = []

    for provider, key_env, model_env, base_env, default_model in specs:
        api_key = os.getenv(key_env)

        if not api_key:
            continue

        entry = _entry_from_raw(
            {
                "provider": provider,
                "model_name": os.getenv(model_env, default_model),
                "api_key_env": key_env,
                "base_url": os.getenv(base_env),
            }
        )

        if entry:
            entries.append(entry)

    ollama_entry = _entry_from_raw(
        {
            "provider": "ollama",
            "model_name": os.getenv("OLLAMA_MODEL", "llama3"),
            "base_url": (
                os.getenv("OLLAMA_BASE_URL") or os.getenv("OLLAMA_HOST")
            ),
            "is_local": True,
        }
    )

    if ollama_entry:
        entries.append(ollama_entry)

    return entries


def load_models() -> list[ModelEntry]:
    merged: dict[str, ModelEntry] = {}

    for entry in _load_env_entries():
        merged[entry.id] = entry

    for entry in _load_file_entries():
        merged[entry.id] = entry

    return list(merged.values())


def _read_active_model_id() -> str | None:
    try:
        parsed = json.loads(ACTIVE_MODEL_FILE.read_text(encoding="utf-8"))
    except (OSError, json.JSONDecodeError):
        return None

    if not isinstance(parsed, dict):
        return None

    active_id = parsed.get("active_model_id")

    return str(active_id) if active_id else None


def get_active_model_id() -> str | None:
    models = load_models()
    stored = _read_active_model_id()

    if stored and any(model.id == stored for model in models):
        return stored

    return models[0].id if models else None


def get_active_model() -> ModelEntry | None:
    active_id = get_active_model_id()

    if not active_id:
        return None

    return next(
        (model for model in load_models() if model.id == active_id),
        None,
    )


def resolve_model(model_id: str | None) -> ModelEntry | None:
    if model_id:
        requested = next(
            (model for model in load_models() if model.id == model_id),
            None,
        )

        if requested:
            return requested

    return get_active_model()


def set_active_model(model_id: str) -> ModelEntry:
    models = load_models()
    selected = next((model for model in models if model.id == model_id), None)

    if not selected:
        raise ValueError("Unknown model id.")

    DATA_DIR.mkdir(parents=True, exist_ok=True)
    ACTIVE_MODEL_FILE.write_text(
        json.dumps({"active_model_id": model_id}, indent=2),
        encoding="utf-8",
    )

    return selected


def mask_key(api_key: str | None) -> str | None:
    if not api_key:
        return None

    if len(api_key) <= 4:
        return "••••"

    return f"••••{api_key[-4:]}"


def to_model_info(entry: ModelEntry, active_id: str | None) -> ModelInfo:
    return ModelInfo(
        id=entry.id,
        provider=entry.provider,
        model_name=entry.model_name,
        base_url=entry.base_url,
        is_local=entry.is_local,
        configured=bool(entry.api_key) or entry.is_local,
        key_last4=mask_key(entry.api_key),
        active=entry.id == active_id,
    )


def save_provider(
    *,
    provider: str,
    api_key: str | None,
    base_url: str | None,
    model_name: str,
) -> ModelEntry:
    normalized = provider.strip().lower()

    if normalized not in SUPPORTED_PROVIDERS:
        raise ValueError("Unsupported provider.")

    if not model_name.strip():
        raise ValueError("Model name is required.")

    resolved_base_url = (
        base_url.strip().rstrip("/")
        if base_url and base_url.strip()
        else DEFAULT_BASE_URLS[normalized]
    )
    raw_entries = _read_raw_models()
    existing_entry = next(
        (
            entry
            for entry in raw_entries
            if str(entry.get("provider", "")).lower() == normalized
            and str(entry.get("model_name", "")) == model_name.strip()
            and str(entry.get("base_url", "") or "").rstrip("/")
            == resolved_base_url
        ),
        None,
    )
    filtered = [
        entry
        for entry in raw_entries
        if entry is not existing_entry
    ]
    new_entry: dict[str, object] = (
        dict(existing_entry) if existing_entry else {}
    )
    new_entry.update(
        {
            "provider": normalized,
            "model_name": model_name.strip(),
            "base_url": resolved_base_url,
            "is_local": normalized == "ollama",
        }
    )

    existing_plaintext = new_entry.pop("api_key", None)

    if api_key:
        new_entry["api_key_encrypted"] = encrypt_str(api_key)
    elif existing_plaintext and not new_entry.get("api_key_encrypted"):
        new_entry["api_key"] = existing_plaintext

    filtered.append(new_entry)
    MODELS_FILE.write_text(
        json.dumps(filtered, indent=2),
        encoding="utf-8",
    )

    try:
        MODELS_FILE.chmod(0o600)
    except OSError:
        pass

    entry = _entry_from_raw(new_entry)

    if not entry:
        raise ValueError("Provider configuration is invalid.")

    return entry


async def ollama_status(base_url: str | None = None) -> str:
    resolved = (
        base_url
        or os.getenv("OLLAMA_BASE_URL")
        or os.getenv("OLLAMA_HOST")
        or DEFAULT_BASE_URLS["ollama"]
    ).rstrip("/")

    try:
        async with httpx.AsyncClient(timeout=1.0) as client:
            response = await client.get(f"{resolved}/api/tags")
    except httpx.HTTPError:
        return "offline"

    return "running" if response.status_code < 400 else "offline"
