from fastapi.testclient import TestClient

PASSWORD = "password123"


def _signup(
    client: TestClient,
    *,
    email: str = "owner@example.com",
    name: str = "Owner",
):
    return client.post(
        "/api/auth/signup",
        json={"email": email, "name": name, "password": PASSWORD},
    )


def test_first_signup_becomes_owner(client: TestClient) -> None:
    response = _signup(client)

    assert response.status_code == 200
    assert response.json()["user"]["role"] == "owner"


def test_second_signup_without_invite_fails(client: TestClient) -> None:
    assert _signup(client).status_code == 200

    response = _signup(
        client,
        email="member@example.com",
        name="Member",
    )

    assert response.status_code == 403


def test_login_with_wrong_password_fails(client: TestClient) -> None:
    assert _signup(client).status_code == 200

    response = client.post(
        "/api/auth/login",
        json={"email": "owner@example.com", "password": "wrong-password"},
    )

    assert response.status_code == 401


def test_five_wrong_logins_then_429(client: TestClient) -> None:
    assert _signup(client).status_code == 200

    for _ in range(5):
        response = client.post(
            "/api/auth/login",
            json={"email": "owner@example.com", "password": "wrong-password"},
        )
        assert response.status_code == 401

    blocked = client.post(
        "/api/auth/login",
        json={"email": "owner@example.com", "password": "wrong-password"},
    )

    assert blocked.status_code == 429
