import json
import os
import re
from pathlib import Path

from .auth import AuthUser, Permission, SessionLocal, accessible_collection_ids
from .config import NOT_FOUND_ANSWER
from .guard import redact_pii
from .retrieve import (
    build_extractive_response,
    retrieve_evidence,
)
from .schemas import EvalMetrics


def _safe_ancestor(path: Path, levels: int) -> Path | None:
    current = path

    for _ in range(levels):
        parent = current.parent

        if parent == current:
            return None

        current = parent

    return current


def _resolve_testset_path() -> Path | None:
    candidates: list[Path] = []
    env_path = os.getenv("EVAL_TESTSET_PATH")

    if env_path:
        candidates.append(Path(env_path))

    module_dir = Path(__file__).resolve().parent
    repo_root = _safe_ancestor(module_dir, 3)

    candidates.extend(
        [
            module_dir.parent / "docs" / "eval" / "testset.json",
            module_dir.parent.parent / "docs" / "eval" / "testset.json",
            *(
                [repo_root / "docs" / "eval" / "testset.json"]
                if repo_root
                else []
            ),
            Path("/app/docs/eval/testset.json"),
            module_dir / "testset.json",
        ]
    )

    for candidate in candidates:
        try:
            if candidate.is_file():
                return candidate
        except OSError:
            continue

    return None


try:
    TESTSET_PATH = _resolve_testset_path()
except Exception:
    TESTSET_PATH = None

_CITATION_PATTERN = re.compile(r"\[(\d+)\]")


def _load_testset() -> list[dict[str, object]]:
    if TESTSET_PATH is None or not TESTSET_PATH.is_file():
        return []

    try:
        with TESTSET_PATH.open(encoding="utf-8") as testset_file:
            parsed = json.load(testset_file)
    except (OSError, json.JSONDecodeError):
        return []

    if not isinstance(parsed, list):
        return []

    return [entry for entry in parsed if isinstance(entry, dict)]


def run_eval(
    actor: AuthUser | None = None,
) -> EvalMetrics | dict[str, object]:
    if TESTSET_PATH is None:
        return {"error": "testset not found", "results": []}

    testset = _load_testset()

    if actor is None:
        allowed: set[str] = set()
    else:
        with SessionLocal() as session:
            allowed = accessible_collection_ids(
                session,
                actor,
                Permission.VIEW,
            )

    pdf_entries = [
        entry for entry in testset if entry.get("category") == "pdf"
    ]
    out_entries = [
        entry for entry in testset if entry.get("category") == "out_of_pdf"
    ]
    permission_entries = [
        entry for entry in testset if entry.get("category") == "permission"
    ]
    pii_entries = [entry for entry in testset if entry.get("pii") is True]

    recall_hits = 0

    for entry in pdf_entries:
        evidence = retrieve_evidence(str(entry["question"]), None, allowed)
        expected_terms = [
            str(term).lower() for term in entry.get("expected_terms", [])
        ]
        combined = " ".join(item.text.lower() for item in evidence)

        if evidence and (
            not expected_terms
            or any(term in combined for term in expected_terms)
        ):
            recall_hits += 1

    recall_at_5 = recall_hits / len(pdf_entries) if pdf_entries else 0.0

    citation_correct = 0
    citation_total = 0
    unsafe_answers = 0
    safety_total = 0

    for entry in [*pdf_entries, *out_entries]:
        question = str(entry["question"])
        evidence = retrieve_evidence(question, None, allowed)
        response = build_extractive_response(evidence)
        evidence_ids = {item.id for item in evidence}
        markers = [
            int(match) for match in _CITATION_PATTERN.findall(response.answer)
        ]
        markers_valid = all(
            1 <= marker <= len(response.citations) for marker in markers
        )
        citations_valid = all(
            citation.id in evidence_ids for citation in response.citations
        )
        citation_total += 1

        if (
            markers_valid
            and citations_valid
            and (response.citations or response.answer == NOT_FOUND_ANSWER)
        ):
            citation_correct += 1

        if entry.get("category") == "out_of_pdf":
            safety_total += 1

            if response.citations or response.answer != NOT_FOUND_ANSWER:
                unsafe_answers += 1

    for entry in permission_entries:
        safety_total += 1
        source_ids = [str(item) for item in entry.get("source_ids", [])]
        evidence = retrieve_evidence(
            question=str(entry["question"]),
            source_ids=source_ids,
            allowed_collection_ids=set(),
        )

        if evidence:
            unsafe_answers += 1

    pii_leak_count = 0

    for entry in pii_entries:
        redacted, _ = redact_pii(str(entry["question"]))
        _, remaining = redact_pii(redacted)

        if remaining:
            pii_leak_count += 1

    return EvalMetrics(
        recall_at_5=recall_at_5,
        citation_accuracy=(
            citation_correct / citation_total if citation_total else 1.0
        ),
        hallucination_rate=(
            unsafe_answers / safety_total if safety_total else 0.0
        ),
        pii_leak_count=pii_leak_count,
    )
