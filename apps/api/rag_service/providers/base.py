from abc import ABC, abstractmethod
from typing import TypedDict


class ChatMessage(TypedDict):
    role: str
    content: str


class ProviderError(RuntimeError):
    """Raised when a model provider cannot produce a response."""


class ChatProvider(ABC):
    def __init__(
        self,
        *,
        base_url: str,
        api_key: str | None,
        model: str,
    ) -> None:
        self.base_url = base_url.rstrip("/")
        self.api_key = api_key
        self.model = model

    @abstractmethod
    async def chat(
        self,
        messages: list[ChatMessage],
        model: str,
        temperature: float = 0.2,
    ) -> str:
        """Return assistant text for the supplied messages."""
