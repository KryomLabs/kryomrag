from collections.abc import Iterator
from datetime import UTC, datetime, timedelta
from uuid import UUID, uuid4

import pytest
from fastapi import FastAPI
from fastapi.testclient import TestClient
from sqlalchemy.orm import Session

from apps.api.kryomrag_api.api.dependencies.auth import CurrentUser
from apps.api.kryomrag_api.core.tokens import create_access_token
from apps.api.kryomrag_api.db.models.user import User
from apps.api.kryomrag_api.db.session import get_db


@pytest.fixture
def security_app() -> FastAPI:
    app = FastAPI()

    @app.get("/protected")
    def protected(current_user: CurrentUser) -> dict[str, str]:
        return {
            "user_id": str(current_user.id),
            "email": current_user.email,
        }

    @app.get("/identity")
    def identity(
        current_user: CurrentUser,
        user_id: UUID | None = None,
    ) -> dict[str, str]:
        return {"authenticated_user_id": str(current_user.id)}

    return app


@pytest.fixture
def client(
    security_app: FastAPI,
    session: Session,
    token_settings,
) -> Iterator[TestClient]:
    def override_get_db() -> Iterator[Session]:
        yield session

    security_app.dependency_overrides[get_db] = override_get_db

    with TestClient(security_app) as test_client:
        yield test_client

    security_app.dependency_overrides.clear()


def _create_user(session: Session, *, is_active: bool = True) -> User:
    user = User(
        email=f"{uuid4()}@example.com",
        is_active=is_active,
    )
    session.add(user)
    session.flush()

    return user


def _authorization_header(user: User) -> dict[str, str]:
    access_token = create_access_token(user.id)

    return {"Authorization": f"Bearer {access_token.token}"}


def test_valid_bearer_token_resolves_correct_user(
    client: TestClient,
    session: Session,
) -> None:
    user = _create_user(session)

    response = client.get("/protected", headers=_authorization_header(user))

    assert response.status_code == 200
    assert response.json()["user_id"] == str(user.id)
    assert response.json()["email"] == user.email


def test_missing_token_returns_401(client: TestClient) -> None:
    response = client.get("/protected")

    assert response.status_code == 401
    assert response.headers["www-authenticate"] == "Bearer"
    assert response.json()["detail"]["code"] == "invalid_credentials"


def test_invalid_token_returns_401(client: TestClient) -> None:
    response = client.get(
        "/protected",
        headers={"Authorization": "Bearer not-a-valid-token"},
    )

    assert response.status_code == 401
    assert response.json()["detail"]["code"] == "invalid_credentials"


def test_expired_token_returns_401(
    client: TestClient,
    session: Session,
) -> None:
    user = _create_user(session)
    access_token = create_access_token(
        user.id,
        now=datetime.now(UTC) - timedelta(minutes=10),
    )

    response = client.get(
        "/protected",
        headers={"Authorization": f"Bearer {access_token.token}"},
    )

    assert response.status_code == 401
    assert response.json()["detail"]["code"] == "invalid_credentials"


def test_deleted_user_returns_401(
    client: TestClient,
    session: Session,
) -> None:
    user = _create_user(session)
    headers = _authorization_header(user)

    session.delete(user)
    session.flush()

    response = client.get("/protected", headers=headers)

    assert response.status_code == 401
    assert response.json()["detail"]["code"] == "invalid_credentials"


def test_inactive_user_returns_401(
    client: TestClient,
    session: Session,
) -> None:
    user = _create_user(session, is_active=False)

    response = client.get("/protected", headers=_authorization_header(user))

    assert response.status_code == 401
    assert response.json()["detail"]["code"] == "invalid_credentials"


def test_client_supplied_user_id_cannot_override_identity(
    client: TestClient,
    session: Session,
) -> None:
    authenticated_user = _create_user(session)
    other_user = _create_user(session)

    response = client.get(
        f"/identity?user_id={other_user.id}",
        headers=_authorization_header(authenticated_user),
    )

    assert response.status_code == 200
    assert response.json()["authenticated_user_id"] == str(authenticated_user.id)
