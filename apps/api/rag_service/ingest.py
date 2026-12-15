from dataclasses import dataclass
from datetime import UTC, datetime
from pathlib import Path
from typing import BinaryIO
from uuid import uuid4

import fitz

from .chunk import chunk_text
from .config import (
    ALLOWED_EXTENSIONS,
    MAX_EXTRACTED_TEXT_BYTES,
    MAX_PDF_PAGES,
    MAX_UPLOAD_BYTES,
)
from .embed import embed_texts
from .guard import redact_pii
from .schemas import SourceInfo
from .store import get_chunks_collection, get_sources_collection

_UPLOAD_LIMIT_MB = MAX_UPLOAD_BYTES // (1024 * 1024)
_TEXT_LIMIT_MB = MAX_EXTRACTED_TEXT_BYTES // (1024 * 1024)


class UnsupportedFileTypeError(ValueError):
    """Raised when an uploaded file type is not supported."""

    def __init__(self, message: str = "Unsupported file type.") -> None:
        super().__init__(message)


class EmptyDocumentError(ValueError):
    """Raised when a document has no readable text."""

    def __init__(self, message: str = "No readable text was found.") -> None:
        super().__init__(message)


class DocumentTooLargeError(ValueError):
    """Raised when an uploaded document exceeds a configured limit."""

    def __init__(self, message: str = "File is too large.") -> None:
        super().__init__(message)


@dataclass(frozen=True)
class ParsedChunk:
    page_no: int
    text: str


def _read_limited(stream: BinaryIO) -> bytes:
    content = stream.read(MAX_UPLOAD_BYTES + 1)

    if len(content) > MAX_UPLOAD_BYTES:
        raise DocumentTooLargeError(
            f"File exceeds the {_UPLOAD_LIMIT_MB} MB limit."
        )

    return content


def _check_text_size(text: str) -> None:
    if len(text.encode("utf-8")) > MAX_EXTRACTED_TEXT_BYTES:
        raise DocumentTooLargeError(
            f"Extracted text exceeds the {_TEXT_LIMIT_MB} MB limit."
        )


def _validate_text(content: bytes) -> str:
    try:
        decoded = content.decode("utf-8-sig")
    except UnicodeDecodeError as exc:
        raise UnsupportedFileTypeError(
            "Text files must be valid UTF-8 text."
        ) from exc

    if "\x00" in decoded:
        raise UnsupportedFileTypeError(
            "Binary files are not supported as text."
        )

    lowered = decoded[:2048].lower()

    if (
        "<!doctype html" in lowered
        or "<html" in lowered
        or "<script" in lowered
    ):
        raise UnsupportedFileTypeError(
            "HTML and JavaScript files are not supported."
        )

    stripped = decoded.lstrip()

    if stripped.startswith(
        (
            "function ",
            "const ",
            "let ",
            "var ",
            "import ",
            "export ",
            "(function",
            "(() =>",
        )
    ):
        raise UnsupportedFileTypeError(
            "JavaScript files are not supported."
        )

    _check_text_size(decoded)

    return decoded


def _validate_pdf(content: bytes) -> None:
    if not content.startswith(b"%PDF"):
        raise UnsupportedFileTypeError(
            "Invalid PDF: the file does not start with %PDF."
        )


def _parse_pdf(content: bytes) -> tuple[int, list[ParsedChunk]]:
    try:
        document = fitz.open(stream=content, filetype="pdf")
    except Exception as exc:
        raise UnsupportedFileTypeError(
            "Invalid or corrupted PDF file."
        ) from exc

    chunks: list[ParsedChunk] = []
    extracted_bytes = 0

    with document:
        page_count = document.page_count

        if page_count > MAX_PDF_PAGES:
            raise DocumentTooLargeError(
                f"PDF exceeds the {MAX_PDF_PAGES}-page limit."
            )

        for page_index in range(page_count):
            page = document.load_page(page_index)
            page_text = page.get_text("text")
            extracted_bytes += len(page_text.encode("utf-8"))

            if extracted_bytes > MAX_EXTRACTED_TEXT_BYTES:
                raise DocumentTooLargeError(
                    f"Extracted text exceeds the {_TEXT_LIMIT_MB} MB limit."
                )

            for text in chunk_text(page_text):
                chunks.append(ParsedChunk(page_no=page_index + 1, text=text))

    return page_count, chunks


def _parse_text(content: bytes) -> tuple[int, list[ParsedChunk]]:
    text = _validate_text(content)
    chunks = [ParsedChunk(page_no=1, text=chunk) for chunk in chunk_text(text)]

    return 1, chunks


def ingest_document(
    file_name: str,
    stream: BinaryIO,
    *,
    collection_id: str,
    owner_id: str,
    allowed_user_ids: list[str],
) -> SourceInfo:
    """Parse, chunk, embed, and persist an uploaded source."""
    safe_name = Path(file_name).name or "document"
    suffix = Path(safe_name).suffix.lower()

    if suffix not in ALLOWED_EXTENSIONS:
        raise UnsupportedFileTypeError(
            "Only PDF, TXT, and MD files are supported."
        )

    content = _read_limited(stream)

    if not content:
        raise EmptyDocumentError

    if suffix == ".pdf":
        _validate_pdf(content)
        pages, parsed_chunks = _parse_pdf(content)
    else:
        pages, parsed_chunks = _parse_text(content)

    if not parsed_chunks:
        raise EmptyDocumentError

    source_id = uuid4().hex
    source_type = suffix.lstrip(".")
    metadata_source_name = redact_pii(safe_name)[0]
    ids = [f"{source_id}:{index}" for index in range(len(parsed_chunks))]
    documents = [chunk.text for chunk in parsed_chunks]
    metadatas = [
        {
            "source_id": source_id,
            "source_name": metadata_source_name,
            "page_no": chunk.page_no,
            "chunk_index": index,
            "source_type": source_type,
            "collection_id": collection_id,
            "owner_id": owner_id,
            "allowed_user_ids": ",".join(sorted(allowed_user_ids)),
        }
        for index, chunk in enumerate(parsed_chunks)
    ]

    embeddings = embed_texts(documents)

    chunks_collection = get_chunks_collection()
    sources_collection = get_sources_collection()

    chunks_collection.add(
        ids=ids,
        documents=documents,
        metadatas=metadatas,
        embeddings=embeddings,
    )

    try:
        sources_collection.add(
            ids=[source_id],
            metadatas=[
                {
                    "name": metadata_source_name,
                    "type": source_type,
                    "pages": pages,
                    "chunks": len(parsed_chunks),
                    "created_at": datetime.now(UTC).isoformat(),
                    "collection_id": collection_id,
                    "owner_id": owner_id,
                    "allowed_user_ids": ",".join(sorted(allowed_user_ids)),
                }
            ],
        )
    except Exception:
        chunks_collection.delete(ids=ids)
        raise

    return SourceInfo(
        id=source_id,
        name=metadata_source_name,
        type=source_type,
        pages=pages,
        chunks=len(parsed_chunks),
        collection_id=collection_id,
    )
