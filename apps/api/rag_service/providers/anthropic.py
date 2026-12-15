import httpx

from .base import ChatMessage, ChatProvider, ProviderError


class AnthropicProvider(ChatProvider):
    provider_label = "Anthropic"

    async def chat(
        self,
        messages: list[ChatMessage],
        model: str,
        temperature: float = 0.2,
    ) -> str:
        system_parts = [
            message["content"]
            for message in messages
            if message["role"] == "system"
        ]
        converted = [
            {"role": message["role"], "content": message["content"]}
            for message in messages
            if message["role"] in {"user", "assistant"}
        ]
        body: dict[str, object] = {
            "model": model,
            "max_tokens": 1024,
            "temperature": temperature,
            "messages": converted,
        }

        if system_parts:
            body["system"] = "\n\n".join(system_parts)

        try:
            async with httpx.AsyncClient(timeout=60) as client:
                response = await client.post(
                    f"{self.base_url}/v1/messages",
                    headers={
                        "Content-Type": "application/json",
                        "anthropic-version": "2023-06-01",
                        "x-api-key": self.api_key or "",
                    },
                    json=body,
                )
        except httpx.HTTPError as exc:
            raise ProviderError("Anthropic provider is unreachable.") from exc

        if response.status_code >= 400:
            raise ProviderError(
                f"Anthropic provider returned HTTP {response.status_code}."
            )

        try:
            content = response.json()["content"]
            text = "".join(
                block.get("text", "")
                for block in content
                if isinstance(block, dict) and block.get("type") == "text"
            )
        except (KeyError, TypeError, ValueError) as exc:
            raise ProviderError(
                "Anthropic provider returned an invalid response."
            ) from exc

        if not text.strip():
            raise ProviderError("Anthropic provider returned an empty response.")

        return text
