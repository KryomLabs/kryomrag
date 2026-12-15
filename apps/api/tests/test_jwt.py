from datetime import UTC, datetime, timedelta

import jwt
import pytest
from fastapi.testclient import TestClient

import main as app_main
from rag_service import auth


def _signup(client: TestClient) -> dict:
    response = client.post(
        "/api/auth/signup",
        json={
            "email": "owner@example.com",
            "name": "Owner",
            "password": "password123",
        },
    )
    assert response.status_code == 200

    return response.json()["user"]


def test_backend_refuses_to_start_without_jwt_secret(
    monkeypatch: pytest.MonkeyPatch,
) -> None:
    monkeypatch.delenv("JWT_SECRET", raising=False)
    monkeypatch.setattr(auth, "ENVIRONMENT", "production")

    with pytest.raises(
        auth.AuthConfigurationError,
        match="JWT_SECRET missing, set in .env",
    ):
        with TestClient(app_main.app):
            pass


def test_chat_with_wrong_jwt_returns_401(client: TestClient) -> None:
    user = _signup(client)
    wrong_token = jwt.encode(
        {
            "sub": user["id"],
            "exp": datetime.now(UTC) + timedelta(minutes=5),
        },
        "wrong-secret-that-is-long-enough-1234567890",
        algorithm="HS256",
    )

    response = client.post(
        "/api/chat",
        headers={"Authorization": f"Bearer {wrong_token}"},
        json={"question": "hello"},
    )

    assert response.status_code == 401
