import re
from dataclasses import dataclass

from .config import MAX_DISTANCE, NOT_FOUND_ANSWER, TOP_K
from .embed import embed_query
from .guard import is_prompt_injection
from .schemas import ChatResponse, Citation, SourceInfo
from .store import get_chunks_collection, get_sources_collection

_WORD_PATTERN = re.compile(r"[a-z0-9]+")
_SENTENCE_PATTERN = re.compile(r"(?<=[.!?])\s+")
_MAX_PASSAGE_LENGTH = 700

_STOPWORDS = {
    "a",
    "about",
    "after",
    "an",
    "and",
    "are",
    "as",
    "at",
    "be",
    "before",
    "between",
    "by",
    "can",
    "could",
    "did",
    "do",
    "document",
    "documents",
    "does",
    "file",
    "files",
    "find",
    "for",
    "from",
    "give",
    "has",
    "have",
    "how",
    "i",
    "in",
    "is",
    "it",
    "its",
    "key",
    "main",
    "of",
    "on",
    "or",
    "paper",
    "papers",
    "please",
    "say",
    "says",
    "show",
    "source",
    "sources",
    "summarise",
    "summarize",
    "summary",
    "tell",
    "text",
    "that",
    "the",
    "their",
    "this",
    "to",
    "was",
    "were",
    "what",
    "when",
    "where",
    "which",
    "who",
    "why",
    "with",
    "would",
    "you",
    "your",
}


@dataclass(frozen=True)
class EvidenceChunk:
    id: str
    source_name: str
    page_no: int
    text: str
    distance: float
    passage: str


def _significant_terms(text: str) -> set[str]:
    return {
        word
        for word in _WORD_PATTERN.findall(text.lower())
        if len(word) > 2 and word not in _STOPWORDS
    }


def _best_sentence(text: str, query_terms: set[str]) -> str:
    sentences = [
        sentence.strip()
        for sentence in _SENTENCE_PATTERN.split(text)
        if sentence.strip()
    ]

    if not sentences:
        return text[:_MAX_PASSAGE_LENGTH]

    def score(sentence: str) -> int:
        words = set(_WORD_PATTERN.findall(sentence.lower()))
        return len(words & query_terms)

    best = max(sentences, key=score)

    if score(best) == 0:
        best = sentences[0]

    return best[:_MAX_PASSAGE_LENGTH]


def list_sources(
    allowed_collection_ids: set[str] | None = None,
) -> list[SourceInfo]:
    result = get_sources_collection().get(include=["metadatas"])
    ids = result.get("ids") or []
    metadatas = result.get("metadatas") or []
    sources: list[SourceInfo] = []

    for source_id, metadata in zip(ids, metadatas, strict=False):
        if not metadata:
            continue

        collection_id = metadata.get("collection_id")

        if (
            allowed_collection_ids is not None
            and str(collection_id) not in allowed_collection_ids
        ):
            continue

        sources.append(
            SourceInfo(
                id=str(source_id),
                name=str(metadata.get("name", "Untitled source")),
                type=str(metadata.get("type", "unknown")),
                pages=int(metadata.get("pages", 0)),
                chunks=int(metadata.get("chunks", 0)),
                collection_id=(
                    str(collection_id) if collection_id else None
                ),
            )
        )

    return sorted(sources, key=lambda source: source.name.lower())


def get_source_collection_ids(
    source_ids: list[str],
) -> dict[str, str | None]:
    if not source_ids:
        return {}

    result = get_sources_collection().get(
        ids=source_ids,
        include=["metadatas"],
    )
    ids = result.get("ids") or []
    metadatas = result.get("metadatas") or []

    return {
        str(source_id): (
            str(metadata.get("collection_id"))
            if metadata and metadata.get("collection_id")
            else None
        )
        for source_id, metadata in zip(ids, metadatas, strict=False)
    }


def delete_source(
    source_id: str,
    allowed_collection_ids: set[str] | None = None,
) -> bool:
    sources_collection = get_sources_collection()
    existing = sources_collection.get(ids=[source_id])

    if not existing.get("ids"):
        return False

    metadata = (existing.get("metadatas") or [None])[0]
    collection_id = metadata.get("collection_id") if metadata else None

    if (
        allowed_collection_ids is not None
        and str(collection_id) not in allowed_collection_ids
    ):
        return False

    get_chunks_collection().delete(where={"source_id": source_id})
    sources_collection.delete(ids=[source_id])

    return True


def retrieve_evidence(
    question: str,
    source_ids: list[str] | None = None,
    allowed_collection_ids: set[str] | None = None,
) -> list[EvidenceChunk]:
    normalized_question = question.strip()

    if not normalized_question:
        return []

    if source_ids is not None and not source_ids:
        return []

    if allowed_collection_ids is not None and not allowed_collection_ids:
        return []

    collection_filter = (
        {"collection_id": {"$in": sorted(allowed_collection_ids)}}
        if allowed_collection_ids is not None
        else None
    )
    source_filter = (
        {"source_id": {"$in": source_ids}} if source_ids else None
    )

    if collection_filter and source_filter:
        where: dict[str, object] | None = {
            "$and": [collection_filter, source_filter]
        }
    else:
        where = collection_filter or source_filter

    result = get_chunks_collection().query(
        query_embeddings=[embed_query(normalized_question)],
        n_results=TOP_K,
        where=where,
        include=["documents", "metadatas", "distances"],
    )

    ids = (result.get("ids") or [[]])[0]
    documents = (result.get("documents") or [[]])[0]
    metadatas = (result.get("metadatas") or [[]])[0]
    distances = (result.get("distances") or [[]])[0]
    query_terms = _significant_terms(normalized_question)
    evidence: list[EvidenceChunk] = []

    for chunk_id, document, metadata, distance in zip(
        ids,
        documents,
        metadatas,
        distances,
        strict=False,
    ):
        if not document or not metadata or distance is None:
            continue

        if is_prompt_injection(document):
            continue

        if (
            allowed_collection_ids is not None
            and str(metadata.get("collection_id"))
            not in allowed_collection_ids
        ):
            continue

        if float(distance) > MAX_DISTANCE:
            continue

        lowered = document.lower()

        if query_terms and not any(term in lowered for term in query_terms):
            continue

        evidence.append(
            EvidenceChunk(
                id=str(chunk_id),
                source_name=str(metadata.get("source_name", "Unknown source")),
                page_no=int(metadata.get("page_no", 1)),
                text=document,
                distance=float(distance),
                passage=_best_sentence(document, query_terms),
            )
        )

    return evidence


def build_extractive_response(evidence: list[EvidenceChunk]) -> ChatResponse:
    if not evidence:
        return ChatResponse(answer=NOT_FOUND_ANSWER, citations=[])

    used = evidence[:3]
    answer = " ".join(
        f"{item.passage} [{index}]"
        for index, item in enumerate(used, start=1)
    )
    citations = [
        Citation(
            id=item.id,
            source_name=item.source_name,
            page_no=item.page_no,
            passage=item.passage,
        )
        for item in used
    ]

    return ChatResponse(answer=answer, citations=citations)


def answer_question(
    question: str,
    source_ids: list[str] | None = None,
    allowed_collection_ids: set[str] | None = None,
) -> ChatResponse:
    return build_extractive_response(
        retrieve_evidence(question, source_ids, allowed_collection_ids)
    )
