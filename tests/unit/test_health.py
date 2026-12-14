from fastapi.testclient import TestClient

from apps.api.kryomrag_api.api.routes import health
from apps.api.kryomrag_api.main import app

client = TestClient(app)


def test_health_endpoint_returns_success():
    response = client.get("/v1/health")

    assert response.status_code == 200

    payload = response.json()

    assert payload["status"] == "ok"
    assert payload["service"] == "KryomRAG"
    assert payload["version"] == "0.1.0"


def test_health_endpoint_returns_request_id():
    response = client.get("/v1/health")

    assert response.status_code == 200
    assert "X-Request-ID" in response.headers


def test_readiness_endpoint_when_database_is_available(monkeypatch):
    monkeypatch.setattr(
        health,
        "check_database_connection",
        lambda: True,
    )

    response = client.get("/v1/health/ready")

    assert response.status_code == 200
    assert response.json()["dependencies"]["postgresql"] == "available"


def test_readiness_endpoint_when_database_is_unavailable(monkeypatch):
    monkeypatch.setattr(
        health,
        "check_database_connection",
        lambda: False,
    )

    response = client.get("/v1/health/ready")

    assert response.status_code == 503
    assert response.json()["detail"]["code"] == "dependency_unavailable"
