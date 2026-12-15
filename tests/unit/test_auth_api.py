import json
from collections.abc import Iterator

import pytest
from fastapi.testclient import TestClient
from sqlalchemy import select
from sqlalchemy.orm import Session

from apps.api.kryomrag_api.db.models.user import User
from apps.api.kryomrag_api.db.session import get_db
from apps.api.kryomrag_api.main import app

PASSWORD = "correct horse battery staple"


@pytest.fixture
def api_client(session: Session, token_settings) -> Iterator[TestClient]:
    def override_get_db() -> Iterator[Session]:
        yield session

    app.dependency_overrides[get_db] = override_get_db

    with TestClient(app) as client:
        yield client

    app.dependency_overrides.clear()


def _register(
    client: TestClient,
    *,
    email: str = "user@example.com",
    password: str = PASSWORD,
    full_name: str | None = None,
):
    payload: dict[str, object] = {
        "email": email,
        "password": password,
    }

    if full_name is not None:
        payload["full_name"] = full_name

    return client.post("/v1/auth/register", json=payload)


def _login(
    client: TestClient,
    *,
    email: str = "user@example.com",
    password: str = PASSWORD,
):
    return client.post(
        "/v1/auth/login",
        json={"email": email, "password": password},
    )


def test_registration_endpoint_creates_user_without_password_material(
    api_client: TestClient,
) -> None:
    response = _register(
        api_client,
        email="User@Example.COM",
        full_name="Ada",
    )

    assert response.status_code == 201

    payload = response.json()

    assert payload["email"] == "user@example.com"
    assert payload["full_name"] == "Ada"
    assert payload["is_active"] is True
    assert "password" not in payload
    assert "password_hash" not in payload
    assert "$argon2" not in json.dumps(payload)


def test_duplicate_registration_returns_generic_error(api_client: TestClient) -> None:
    assert _register(api_client).status_code == 201

    response = _register(api_client, email="USER@example.com")

    assert response.status_code == 400
    assert response.json()["detail"] == {
        "code": "registration_failed",
        "message": "Registration could not be completed.",
    }


def test_login_endpoint_returns_token_and_safe_user(api_client: TestClient) -> None:
    assert _register(api_client).status_code == 201

    response = _login(api_client, email="USER@example.com")

    assert response.status_code == 200

    payload = response.json()

    assert payload["token_type"] == "bearer"
    assert payload["expires_in"] > 0
    assert payload["access_token"]
    assert payload["user"]["email"] == "user@example.com"
    assert "password_hash" not in json.dumps(payload)
    assert "$argon2" not in json.dumps(payload)


def test_login_failures_are_generic(api_client: TestClient) -> None:
    assert _register(api_client).status_code == 201

    wrong_password = _login(api_client, password="incorrect password")
    unknown_email = _login(api_client, email="unknown@example.com")

    for response in (wrong_password, unknown_email):
        assert response.status_code == 401
        assert response.headers["www-authenticate"] == "Bearer"
        assert response.json()["detail"] == {
            "code": "invalid_credentials",
            "message": "Invalid email or password.",
        }


def test_inactive_user_cannot_login(api_client: TestClient, session: Session) -> None:
    assert _register(api_client).status_code == 201

    user = session.scalar(select(User))
    assert user is not None
    user.is_active = False
    session.flush()

    response = _login(api_client)

    assert response.status_code == 401
    assert response.json()["detail"]["code"] == "invalid_credentials"
