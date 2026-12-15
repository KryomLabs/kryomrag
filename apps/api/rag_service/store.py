from functools import lru_cache

import chromadb

from .config import CHROMA_DIR

CHUNKS_COLLECTION = "kryomrag_chunks"
SOURCES_COLLECTION = "kryomrag_sources"


@lru_cache(maxsize=1)
def get_client():
    CHROMA_DIR.mkdir(parents=True, exist_ok=True)

    return chromadb.PersistentClient(path=str(CHROMA_DIR))


@lru_cache(maxsize=1)
def get_chunks_collection():
    return get_client().get_or_create_collection(
        name=CHUNKS_COLLECTION,
        metadata={"hnsw:space": "cosine"},
    )


@lru_cache(maxsize=1)
def get_sources_collection():
    return get_client().get_or_create_collection(name=SOURCES_COLLECTION)
