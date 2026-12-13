from functools import lru_cache
from typing import Literal

from pydantic import Field, SecretStr
from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    model_config = SettingsConfigDict(
        env_file=".env",
        env_prefix="KRYOMRAG_",
        case_sensitive=False,
        extra="ignore",
        validate_default=True,
    )

    app_name: str = "KryomRAG"
    app_version: str = "0.1.0"

    environment: Literal["development", "testing", "staging", "production"] = (
        "development"
    )

    debug: bool = False
    log_level: str = "INFO"

    database_url: SecretStr = Field(
        default=SecretStr(
            "postgresql+psycopg://kryomrag:kryomrag_dev@localhost:5432/kryomrag"
        ),
        repr=False,
    )

    database_pool_size: int = Field(default=5, ge=1, le=50)
    database_max_overflow: int = Field(default=10, ge=0, le=100)
    database_pool_timeout: int = Field(default=30, ge=1, le=300)
    database_pool_recycle: int = Field(default=1800, ge=60)

    api_prefix: str = "/v1"

    @property
    def is_production(self) -> bool:
        return self.environment == "production"


@lru_cache(maxsize=1)
def get_settings() -> Settings:
    return Settings()


settings = get_settings()