import json

import pytest
from cryptography.fernet import Fernet
from fastapi.testclient import TestClient
from rag_service import auth, crypto, model_config
from sqlalchemy import select


def test_encrypt_decrypt_roundtrip(monkeypatch: pytest.MonkeyPatch) -> None:
    monkeypatch.setenv("ENCRYPTION_KEY", Fernet.generate_key().decode())
    value = "hello @ 123"

    assert crypto.decrypt_str(crypto.encrypt_str(value)) == value


def test_wrong_key_cannot_decrypt(monkeypatch: pytest.MonkeyPatch) -> None:
    monkeypatch.setenv("ENCRYPTION_KEY", Fernet.generate_key().decode())
    token = crypto.encrypt_str("secret value")
    monkeypatch.setenv("ENCRYPTION_KEY", Fernet.generate_key().decode())

    with pytest.raises(crypto.EncryptionError):
        crypto.decrypt_str(token)


def test_models_json_plaintext_key_is_migrated(
    tmp_path,
    monkeypatch: pytest.MonkeyPatch,
) -> None:
    monkeypatch.setenv("ENCRYPTION_KEY", Fernet.generate_key().decode())
    models_file = tmp_path / "models.json"
    models_file.write_text(
        json.dumps(
            [
                {
                    "provider": "openai",
                    "model_name": "gpt-test",
                    "base_url": "https://api.openai.com/v1",
                    "api_key": "sk-plaintext-secret-1234",
                    "is_local": False,
                }
            ]
        ),
        encoding="utf-8",
    )
    monkeypatch.setattr(model_config, "MODELS_FILE", models_file)

    model_config._read_raw_models()
    stored = json.loads(models_file.read_text(encoding="utf-8"))
    entries = model_config._load_file_entries()

    assert "api_key" not in stored[0]
    assert stored[0]["api_key_encrypted"]
    assert "sk-plaintext-secret-1234" not in models_file.read_text(
        encoding="utf-8"
    )
    assert entries[0].api_key == "sk-plaintext-secret-1234"


def test_model_info_returns_only_last_four(
    monkeypatch: pytest.MonkeyPatch,
) -> None:
    monkeypatch.setenv("ENCRYPTION_KEY", Fernet.generate_key().decode())
    entry = model_config.ModelEntry(
        id="model-1",
        provider="openai",
        model_name="gpt-test",
        base_url="https://api.openai.com/v1",
        is_local=False,
        api_key="sk-super-secret-1234",
    )

    info = model_config.to_model_info(entry, "model-1")
    serialized = info.model_dump_json()

    assert info.key_last4 == "••••1234"
    assert "sk-super-secret-1234" not in serialized


def test_missing_key_fails_closed_in_production(
    monkeypatch: pytest.MonkeyPatch,
) -> None:
    monkeypatch.delenv("ENCRYPTION_KEY", raising=False)
    monkeypatch.setattr(crypto, "ENVIRONMENT", "production")

    with pytest.raises(
        crypto.EncryptionConfigurationError,
        match="ENCRYPTION_KEY missing",
    ):
        crypto.get_encryption_key()


def test_user_email_is_encrypted_at_rest(client: TestClient) -> None:
    response = client.post(
        "/api/auth/signup",
        json={
            "email": "owner@example.com",
            "name": "Owner",
            "password": "password123",
        },
    )

    assert response.status_code == 200
    assert response.json()["user"]["email"] == "owner@example.com"

    with auth.SessionLocal() as session:
        user = session.scalar(select(auth.User))

    assert user is not None
    assert user.email != "owner@example.com"
    assert crypto.decrypt_str(user.email) == "owner@example.com"
    assert user.email_index == crypto.email_lookup_hash("owner@example.com")
