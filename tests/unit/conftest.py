from collections.abc import Iterator

import pytest
from pydantic import SecretStr
from sqlalchemy import create_engine
from sqlalchemy.orm import Session, sessionmaker
from sqlalchemy.pool import StaticPool

from apps.api.kryomrag_api.core import tokens
from apps.api.kryomrag_api.core.config import Settings
from apps.api.kryomrag_api.db.base import Base

TEST_JWT_SECRET = (
    "test-secret-that-is-long-enough-1234567890-abcdefghijklmnopqrstuvwxyz-ABCDEFG"
)
TEST_JWT_ISSUER = "kryomrag-tests"
TEST_JWT_AUDIENCE = "kryomrag-tests-api"


@pytest.fixture
def session() -> Iterator[Session]:
    engine = create_engine(
        "sqlite+pysqlite://",
        connect_args={"check_same_thread": False},
        poolclass=StaticPool,
    )
    Base.metadata.create_all(engine)

    factory = sessionmaker(bind=engine, expire_on_commit=False)

    with factory() as db:
        yield db

    Base.metadata.drop_all(engine)
    engine.dispose()


@pytest.fixture
def token_settings(monkeypatch: pytest.MonkeyPatch) -> Settings:
    test_settings = Settings(
        environment="testing",
        jwt_secret_key=SecretStr(TEST_JWT_SECRET),
        jwt_algorithm="HS256",
        jwt_issuer=TEST_JWT_ISSUER,
        jwt_audience=TEST_JWT_AUDIENCE,
        jwt_access_token_expire_minutes=5,
    )
    monkeypatch.setattr(tokens, "settings", test_settings)

    return test_settings
