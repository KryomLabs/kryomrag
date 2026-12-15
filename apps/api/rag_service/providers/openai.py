import httpx

from .base import ChatMessage, ChatProvider, ProviderError


class OpenAICompatibleProvider(ChatProvider):
    """Adapter for OpenAI-compatible chat completion APIs."""

    provider_label = "OpenAI-compatible"

    async def chat(
        self,
        messages: list[ChatMessage],
        model: str,
        temperature: float = 0.2,
    ) -> str:
        headers = {"Content-Type": "application/json"}

        if self.api_key:
            headers["Authorization"] = f"Bearer {self.api_key}"

        try:
            async with httpx.AsyncClient(timeout=60) as client:
                response = await client.post(
                    f"{self.base_url}/chat/completions",
                    headers=headers,
                    json={
                        "model": model,
                        "messages": messages,
                        "temperature": temperature,
                    },
                )
        except httpx.HTTPError as exc:
            raise ProviderError(
                f"{self.provider_label} provider is unreachable."
            ) from exc

        if response.status_code >= 400:
            raise ProviderError(
                f"{self.provider_label} provider returned HTTP "
                f"{response.status_code}."
            )

        try:
            content = response.json()["choices"][0]["message"]["content"]
        except (IndexError, KeyError, TypeError, ValueError) as exc:
            raise ProviderError(
                f"{self.provider_label} provider returned an invalid response."
            ) from exc

        if not isinstance(content, str) or not content.strip():
            raise ProviderError(
                f"{self.provider_label} provider returned an empty response."
            )

        return content
