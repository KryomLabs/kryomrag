from functools import lru_cache

from .config import EMBEDDING_MODEL_NAME


@lru_cache(maxsize=1)
def get_model():
    from sentence_transformers import SentenceTransformer

    return SentenceTransformer(EMBEDDING_MODEL_NAME)


def embed_texts(texts: list[str]) -> list[list[float]]:
    if not texts:
        return []

    vectors = get_model().encode(
        texts,
        batch_size=32,
        normalize_embeddings=True,
        show_progress_bar=False,
    )

    return [vector.tolist() for vector in vectors]


def embed_query(text: str) -> list[float]:
    vectors = embed_texts([text])

    if not vectors:
        raise ValueError("Cannot embed an empty query.")

    return vectors[0]
