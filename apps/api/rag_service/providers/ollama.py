import httpx

from .base import ChatMessage, ChatProvider, ProviderError


class OllamaProvider(ChatProvider):
    provider_label = "Ollama"

    async def chat(
        self,
        messages: list[ChatMessage],
        model: str,
        temperature: float = 0.2,
    ) -> str:
        try:
            async with httpx.AsyncClient(timeout=120) as client:
                response = await client.post(
                    f"{self.base_url}/api/chat",
                    json={
                        "model": model,
                        "messages": messages,
                        "stream": False,
                        "options": {"temperature": temperature},
                    },
                )
        except httpx.HTTPError as exc:
            raise ProviderError("Ollama is not reachable.") from exc

        if response.status_code >= 400:
            raise ProviderError(
                f"Ollama returned HTTP {response.status_code}."
            )

        try:
            content = response.json()["message"]["content"]
        except (KeyError, TypeError, ValueError) as exc:
            raise ProviderError(
                "Ollama returned an invalid response."
            ) from exc

        if not isinstance(content, str) or not content.strip():
            raise ProviderError("Ollama returned an empty response.")

        return content
