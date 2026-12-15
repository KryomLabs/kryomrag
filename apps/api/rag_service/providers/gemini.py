import httpx

from .base import ChatMessage, ChatProvider, ProviderError


class GeminiProvider(ChatProvider):
    provider_label = "Gemini"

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
        contents = [
            {
                "role": "model" if message["role"] == "assistant" else "user",
                "parts": [{"text": message["content"]}],
            }
            for message in messages
            if message["role"] in {"user", "assistant"}
        ]
        body: dict[str, object] = {
            "contents": contents,
            "generationConfig": {"temperature": temperature},
        }

        if system_parts:
            body["systemInstruction"] = {
                "parts": [{"text": "\n\n".join(system_parts)}]
            }

        normalized_model = model.removeprefix("models/")

        try:
            async with httpx.AsyncClient(timeout=60) as client:
                response = await client.post(
                    f"{self.base_url}/v1beta/models/"
                    f"{normalized_model}:generateContent",
                    headers={
                        "Content-Type": "application/json",
                        "x-goog-api-key": self.api_key or "",
                    },
                    json=body,
                )
        except httpx.HTTPError as exc:
            raise ProviderError("Gemini provider is unreachable.") from exc

        if response.status_code >= 400:
            raise ProviderError(
                f"Gemini provider returned HTTP {response.status_code}."
            )

        try:
            parts = response.json()["candidates"][0]["content"]["parts"]
            text = "".join(
                part.get("text", "")
                for part in parts
                if isinstance(part, dict)
            )
        except (IndexError, KeyError, TypeError, ValueError) as exc:
            raise ProviderError(
                "Gemini provider returned an invalid response."
            ) from exc

        if not text.strip():
            raise ProviderError("Gemini provider returned an empty response.")

        return text
