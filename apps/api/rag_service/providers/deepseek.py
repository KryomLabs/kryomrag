from .openai import OpenAICompatibleProvider


class DeepSeekProvider(OpenAICompatibleProvider):
    provider_label = "DeepSeek"

    def __init__(
        self,
        *,
        base_url: str = "https://api.deepseek.com/v1",
        api_key: str,
        model: str,
    ) -> None:
        super().__init__(base_url=base_url, api_key=api_key, model=model)
