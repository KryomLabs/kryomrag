import secrets
from functools import lru_cache
from typing import Literal

from pydantic import Field, SecretStr, model_validator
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

    environment: Literal["development", "testing", "staging", "production"] = "development"

    debug: bool = False
    log_level: str = "INFO"

    database_url: SecretStr = Field(
        default=SecretStr("postgresql+psycopg://kryomrag:kryomrag_dev@localhost:5432/kryomrag"),
        repr=False,
    )

    database_pool_size: int = Field(default=5, ge=1, le=50)
    database_max_overflow: int = Field(default=10, ge=0, le=100)
    database_pool_timeout: int = Field(default=30, ge=1, le=300)
    database_pool_recycle: int = Field(default=1800, ge=60)

    api_prefix: str = "/v1"

    jwt_secret_key: SecretStr = Field(
        default_factory=lambda: SecretStr(secrets.token_urlsafe(64)),
        repr=False,
    )
    jwt_algorithm: Literal["HS256", "HS384", "HS512"] = "HS256"
    jwt_issuer: str = "kryomrag"
    jwt_audience: str = "kryomrag-api"
    jwt_access_token_expire_minutes: int = Field(default=15, ge=1, le=1440)

    @model_validator(mode="after")
    def validate_jwt_secret(self) -> "Settings":
        if self.environment in {"staging", "production"}:
            if "jwt_secret_key" not in self.model_fields_set:
                raise ValueError(
                    "KRYOMRAG_JWT_SECRET_KEY must be configured in staging and production."
                )

            if len(self.jwt_secret_key.get_secret_value()) < 32:
                raise ValueError("KRYOMRAG_JWT_SECRET_KEY must be at least 32 characters.")

        return self

    @property
    def is_production(self) -> bool:
        return self.environment == "production"


@lru_cache(maxsize=1)
def get_settings() -> Settings:
    return Settings()


settings = get_settings()
