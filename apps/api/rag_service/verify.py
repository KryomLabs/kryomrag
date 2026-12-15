from __future__ import annotations

import re
from dataclasses import dataclass
from typing import TYPE_CHECKING

if TYPE_CHECKING:
    from .retrieve import EvidenceChunk

NOT_VERIFIED_NOTE = "Extractive answer - LLM se verify nahi hua"
REMOVED_POINT_NOTE = "Ye point source me nahi mila, isliye hataya gaya."

_CITATION_PATTERN = re.compile(r"\[(\d+)\]")
_SEGMENT_PATTERN = re.compile(r"(?<=[.!?])\s+|\n+")
_WORD_PATTERN = re.compile(r"[a-z0-9]+")

_STOPWORDS = {
    "a",
    "an",
    "and",
    "are",
    "as",
    "at",
    "be",
    "by",
    "for",
    "from",
    "in",
    "is",
    "it",
    "of",
    "on",
    "or",
    "that",
    "the",
    "this",
    "to",
    "was",
    "were",
    "with",
}


@dataclass(frozen=True)
class VerificationResult:
    answer: str
    verified: bool
    note: str | None
    fallback_required: bool = False


def _segment_terms(segment: str) -> set[str]:
    without_citations = _CITATION_PATTERN.sub(" ", segment)
    without_placeholders = re.sub(
        r"\[[A-Z ]+ HIDDEN\]",
        " ",
        without_citations,
    )

    return {
        word
        for word in _WORD_PATTERN.findall(without_placeholders.lower())
        if len(word) > 2 and word not in _STOPWORDS
    }


def _is_supported(
    segment: str,
    cited_numbers: list[int],
    evidence: list[EvidenceChunk],
) -> bool:
    terms = _segment_terms(segment)

    if not terms:
        return True

    supporting_text = " ".join(
        evidence[number - 1].text.lower() for number in cited_numbers
    )

    return any(term in supporting_text for term in terms)


def verify_answer(
    answer: str,
    evidence: list[EvidenceChunk],
) -> VerificationResult:
    """Check citation validity and remove uncited or unsupported points."""
    if not answer.strip() or not evidence:
        return VerificationResult(
            answer="",
            verified=False,
            note=NOT_VERIFIED_NOTE,
            fallback_required=True,
        )

    kept: list[str] = []
    removed = 0

    for segment in _SEGMENT_PATTERN.split(answer):
        cleaned = segment.strip()

        if not cleaned:
            continue

        cited_numbers = [
            int(match) for match in _CITATION_PATTERN.findall(cleaned)
        ]

        if not cited_numbers:
            removed += 1
            continue

        if any(
            number < 1 or number > len(evidence)
            for number in cited_numbers
        ):
            return VerificationResult(
                answer="",
                verified=False,
                note=NOT_VERIFIED_NOTE,
                fallback_required=True,
            )

        if not _is_supported(cleaned, cited_numbers, evidence):
            removed += 1
            continue

        kept.append(cleaned)

    if not kept:
        return VerificationResult(
            answer="",
            verified=False,
            note=NOT_VERIFIED_NOTE,
            fallback_required=True,
        )

    note = (
        f"{removed} point(s) removed. {REMOVED_POINT_NOTE}"
        if removed
        else None
    )

    return VerificationResult(
        answer=" ".join(kept),
        verified=True,
        note=note,
    )
