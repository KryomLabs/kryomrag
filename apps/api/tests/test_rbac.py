from fastapi.testclient import TestClient

from rag_service import auth
from rag_service.schemas import (
    AcceptInviteRequest,
    InviteRequest,
    ShareCollectionRequest,
    SignupRequest,
)


def _create_owner():
    return auth.signup(
        SignupRequest(
            email="owner@example.com",
            name="Owner",
            password="password123",
        )
    ).user


def _invite(owner, email: str, role: str):
    invite = auth.invite_member(
        owner,
        InviteRequest(email=email, role=role),
    )

    return auth.accept_invite(
        AcceptInviteRequest(
            token=invite.token,
            name=email.split("@")[0],
            password="password123",
        )
    ).user


def _headers(user) -> dict[str, str]:
    return {"Authorization": f"Bearer {auth.create_access_token(user.id)}"}


def test_member_cannot_read_private_collection_then_can_after_share(
    client: TestClient,
    knowledge_store,
    fixed_embedding,
    monkeypatch,
) -> None:
    owner = _create_owner()
    member = _invite(owner, "member@example.com", "member")
    collection = auth.create_collection(owner, "Private Research")

    knowledge_store.sources.add(
        ids=["source-private"],
        metadatas=[
            {
                "name": "private.pdf",
                "type": "pdf",
                "pages": 1,
                "chunks": 1,
                "collection_id": collection.id,
                "owner_id": owner.id,
                "allowed_user_ids": owner.id,
            }
        ],
    )
    knowledge_store.chunks.add(
        ids=["chunk-private"],
        documents=[
            "The private finding is secret chunk text that must stay hidden."
        ],
        metadatas=[
            {
                "source_id": "source-private",
                "source_name": "private.pdf",
                "page_no": 1,
                "chunk_index": 0,
                "source_type": "pdf",
                "collection_id": collection.id,
                "owner_id": owner.id,
                "allowed_user_ids": owner.id,
            }
        ],
        embeddings=[fixed_embedding],
    )
    monkeypatch.setattr("main.resolve_model", lambda _model_id: None)

    denied = client.post(
        "/api/chat",
        headers=_headers(member),
        json={
            "question": "What is the private finding?",
            "source_ids": ["source-private"],
        },
    )

    assert denied.status_code == 200
    assert denied.json()["answer"] == "Aapko is collection ka access nahi hai"
    assert "secret chunk text" not in denied.text

    auth.share_collection(
        owner,
        collection.id,
        ShareCollectionRequest(user_id=member.id, permission="chat"),
    )

    allowed = client.post(
        "/api/chat",
        headers=_headers(member),
        json={
            "question": "What is the private finding?",
            "source_ids": ["source-private"],
        },
    )

    assert allowed.status_code == 200
    assert "secret chunk text" in allowed.json()["answer"]


def test_viewer_cannot_upload(client: TestClient) -> None:
    owner = _create_owner()
    viewer = _invite(owner, "viewer@example.com", "viewer")

    response = client.post(
        "/api/sources/upload",
        headers=_headers(viewer),
        files={"file": ("note.txt", b"hello", "text/plain")},
    )

    assert response.status_code == 403
