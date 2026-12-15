from uuid import uuid4

import pytest
from fastapi import HTTPException
from fastapi.testclient import TestClient
from sqlalchemy import select

from rag_service import auth, developer_api
from rag_service.schemas import SignupRequest


def _owner():
    return auth.signup(
        SignupRequest(
            email="owner@example.com",
            name="Owner",
            password="password123",
        )
    ).user


def test_invalid_api_key_returns_401(client: TestClient) -> None:
    response = client.post(
        "/v1/chat/completions",
        headers={"X-API-Key": "invalid-key"},
        json={"messages": [{"role": "user", "content": "hello"}]},
    )

    assert response.status_code == 401


def test_valid_api_key_returns_citations(
    client: TestClient,
    knowledge_store,
    fixed_embedding,
    monkeypatch,
) -> None:
    owner = _owner()
    raw_key, _record = developer_api.create_api_key(owner, "test key")

    with auth.SessionLocal() as session:
        collection = session.scalar(
            select(auth.Collection).where(auth.Collection.owner_id == owner.id)
        )

    assert collection is not None

    knowledge_store.sources.add(
        ids=["source-1"],
        metadatas=[
            {
                "name": "paper.txt",
                "type": "txt",
                "pages": 1,
                "chunks": 1,
                "collection_id": collection.id,
                "owner_id": owner.id,
                "allowed_user_ids": owner.id,
            }
        ],
    )
    knowledge_store.chunks.add(
        ids=["chunk-1"],
        documents=["The private finding is secret chunk text."],
        metadatas=[
            {
                "source_id": "source-1",
                "source_name": "paper.txt",
                "page_no": 1,
                "chunk_index": 0,
                "source_type": "txt",
                "collection_id": collection.id,
                "owner_id": owner.id,
                "allowed_user_ids": owner.id,
            }
        ],
        embeddings=[fixed_embedding],
    )
    monkeypatch.setattr(
        "rag_service.developer_api.resolve_model",
        lambda _model_name: None,
    )

    response = client.post(
        "/v1/chat/completions",
        headers={"X-API-Key": raw_key},
        json={
            "messages": [
                {"role": "user", "content": "What is the private finding?"}
            ],
            "collection_ids": [collection.id],
        },
    )

    assert response.status_code == 200

    payload = response.json()
    message = payload["choices"][0]["message"]

    assert "secret chunk text" in message["content"]
    assert len(message["citations"]) == 1
    assert message["citations"][0]["source_name"] == "paper.txt"


def test_api_key_rate_limit_61st_request() -> None:
    key_id = uuid4().hex

    for _ in range(60):
        developer_api._check_api_rate_limit(key_id)

    with pytest.raises(HTTPException) as exc_info:
        developer_api._check_api_rate_limit(key_id)

    assert exc_info.value.status_code == 429
