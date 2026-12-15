from .anthropic import AnthropicProvider
from .base import ChatMessage, ChatProvider, ProviderError
from .deepseek import DeepSeekProvider
from .gemini import GeminiProvider
from .ollama import OllamaProvider
from .openai import OpenAICompatibleProvider

DEFAULT_BASE_URLS = {
    "openai": "https://api.openai.com/v1",
    "anthropic": "https://api.anthropic.com",
    "gemini": "https://generativelanguage.googleapis.com",
    "deepseek": "https://api.deepseek.com/v1",
    "ollama": "http://localhost:11434",
    "groq": "https://api.groq.com/openai/v1",
    "mistral": "https://api.mistral.ai/v1",
}

SUPPORTED_PROVIDERS = set(DEFAULT_BASE_URLS)


def create_provider(
    provider: str,
    *,
    base_url: str | None,
    api_key: str | None,
    model: str,
) -> ChatProvider | None:
    normalized = provider.strip().lower()
    resolved_base_url = (base_url or DEFAULT_BASE_URLS.get(normalized, "")).rstrip("/")

    if not resolved_base_url or normalized not in SUPPORTED_PROVIDERS:
        return None

    if normalized == "ollama":
        return OllamaProvider(
            base_url=resolved_base_url,
            api_key=None,
            model=model,
        )

    if not api_key:
        return None

    if normalized == "anthropic":
        return AnthropicProvider(
            base_url=resolved_base_url,
            api_key=api_key,
            model=model,
        )

    if normalized == "gemini":
        return GeminiProvider(
            base_url=resolved_base_url,
            api_key=api_key,
            model=model,
        )

    if normalized == "deepseek":
        return DeepSeekProvider(
            base_url=resolved_base_url,
            api_key=api_key,
            model=model,
        )

    return OpenAICompatibleProvider(
        base_url=resolved_base_url,
        api_key=api_key,
        model=model,
    )


__all__ = [
    "ChatMessage",
    "ChatProvider",
    "DEFAULT_BASE_URLS",
    "ProviderError",
    "SUPPORTED_PROVIDERS",
    "create_provider",
]
