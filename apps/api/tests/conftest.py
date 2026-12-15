import math
import os
import shutil
import sys
import tempfile
import types
from pathlib import Path
from typing import Any

import pytest
from cryptography.fernet import Fernet
from fastapi.testclient import TestClient

TEST_DATA_DIR = Path(tempfile.mkdtemp(prefix="kryomrag-tests-"))
os.environ["KRYOMRAG_DATA_DIR"] = str(TEST_DATA_DIR)
os.environ["JWT_SECRET"] = "test-secret-that-is-long-enough-for-tests"
os.environ["ENCRYPTION_KEY"] = Fernet.generate_key().decode()
os.environ["KRYOMRAG_ENVIRONMENT"] = "testing"

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

try:
    import chromadb  # noqa: F401

    HAS_CHROMA = True
except ImportError:
    HAS_CHROMA = False
    chromadb_stub = types.ModuleType("chromadb")
    chromadb_stub.PersistentClient = lambda **kwargs: None
    sys.modules["chromadb"] = chromadb_stub

try:
    import fitz  # noqa: F401
except ImportError:
    fitz_stub = types.ModuleType("fitz")
    fitz_stub.open = lambda *args, **kwargs: (_ for _ in ()).throw(
        RuntimeError("PyMuPDF is not installed in the test environment")
    )
    sys.modules["fitz"] = fitz_stub

from rag_service import auth, developer_api, model_config, rate_limit  # noqa: E402
import main as app_main  # noqa: E402


def pytest_sessionfinish(session, exitstatus) -> None:
    shutil.rmtree(TEST_DATA_DIR, ignore_errors=True)


class FakeCollection:
    """Small in-memory subset of the Chroma collection API used by tests."""

    def __init__(self) -> None:
        self.items: dict[str, dict[str, Any]] = {}

    def add(
        self,
        ids: list[str],
        documents: list[str] | None = None,
        metadatas: list[dict[str, Any]] | None = None,
        embeddings: list[list[float]] | None = None,
        **_kwargs,
    ) -> None:
        for index, item_id in enumerate(ids):
            self.items[item_id] = {
                "document": documents[index] if documents else None,
                "metadata": metadatas[index] if metadatas else {},
                "embedding": embeddings[index] if embeddings else None,
            }

    def get(
        self,
        ids: list[str] | None = None,
        where: dict[str, Any] | None = None,
        include: list[str] | None = None,
        **_kwargs,
    ) -> dict[str, Any]:
        selected = [
            (item_id, item)
            for item_id, item in self.items.items()
            if (ids is None or item_id in ids)
            and _matches(item["metadata"], where)
        ]

        result: dict[str, Any] = {
            "ids": [item_id for item_id, _ in selected],
            "documents": [item["document"] for _, item in selected],
            "metadatas": [item["metadata"] for _, item in selected],
        }

        if include and "embeddings" in include:
            result["embeddings"] = [item["embedding"] for _, item in selected]

        return result

    def delete(
        self,
        ids: list[str] | None = None,
        where: dict[str, Any] | None = None,
        **_kwargs,
    ) -> None:
        to_delete = [
            item_id
            for item_id, item in self.items.items()
            if (ids is None or item_id in ids)
            and _matches(item["metadata"], where)
        ]

        for item_id in to_delete:
            del self.items[item_id]

    def query(
        self,
        query_embeddings: list[list[float]],
        n_results: int,
        where: dict[str, Any] | None = None,
        include: list[str] | None = None,
        **_kwargs,
    ) -> dict[str, Any]:
        query = query_embeddings[0]
        matches = [
            (
                _cosine_distance(query, item["embedding"]),
                item_id,
                item,
            )
            for item_id, item in self.items.items()
            if item["embedding"] is not None
            and _matches(item["metadata"], where)
        ]
        matches.sort(key=lambda row: row[0])
        selected = matches[:n_results]

        return {
            "ids": [[item_id for _, item_id, _ in selected]],
            "documents": [[item["document"] for _, _, item in selected]],
            "metadatas": [[item["metadata"] for _, _, item in selected]],
            "distances": [[distance for distance, _, _ in selected]],
        }

    def count(self) -> int:
        return len(self.items)


def _cosine_distance(left: list[float], right: list[float]) -> float:
    dot = sum(a * b for a, b in zip(left, right, strict=False))
    left_norm = math.sqrt(sum(value * value for value in left))
    right_norm = math.sqrt(sum(value * value for value in right))

    if not left_norm or not right_norm:
        return 1.0

    return 1.0 - (dot / (left_norm * right_norm))


def _matches(metadata: dict[str, Any], where: dict[str, Any] | None) -> bool:
    if not where:
        return True

    if "$and" in where:
        return all(_matches(metadata, clause) for clause in where["$and"])

    if "$or" in where:
        return any(_matches(metadata, clause) for clause in where["$or"])

    for key, condition in where.items():
        value = metadata.get(key)

        if isinstance(condition, dict):
            if "$in" in condition and value not in condition["$in"]:
                return False
        elif value != condition:
            return False

    return True


@pytest.fixture
def knowledge_store(tmp_path: Path, monkeypatch: pytest.MonkeyPatch):
    if HAS_CHROMA:
        client = chromadb.PersistentClient(path=str(tmp_path / "chroma"))
        chunks = client.get_or_create_collection(
            name="test_chunks",
            metadata={"hnsw:space": "cosine"},
        )
        sources = client.get_or_create_collection(name="test_sources")
    else:
        chunks = FakeCollection()
        sources = FakeCollection()

    monkeypatch.setattr(
        "rag_service.retrieve.get_chunks_collection",
        lambda: chunks,
    )
    monkeypatch.setattr(
        "rag_service.retrieve.get_sources_collection",
        lambda: sources,
    )
    monkeypatch.setattr(
        "rag_service.ingest.get_chunks_collection",
        lambda: chunks,
    )
    monkeypatch.setattr(
        "rag_service.ingest.get_sources_collection",
        lambda: sources,
    )

    return types.SimpleNamespace(chunks=chunks, sources=sources)


@pytest.fixture
def fixed_embedding(monkeypatch: pytest.MonkeyPatch) -> list[float]:
    vector = [1.0, 0.0]
    monkeypatch.setattr(
        "rag_service.retrieve.embed_query",
        lambda _text: vector,
    )

    return vector


@pytest.fixture(autouse=True)
def clean_auth_db():
    auth.Base.metadata.drop_all(auth.engine)
    auth.Base.metadata.create_all(auth.engine)
    developer_api._rate_buckets.clear()
    model_config.ACTIVE_MODEL_FILE.unlink(missing_ok=True)
    rate_limit.clear_login_failures("testclient")
    yield
    rate_limit.clear_login_failures("testclient")


@pytest.fixture
def client():
    with TestClient(app_main.app) as test_client:
        yield test_client
