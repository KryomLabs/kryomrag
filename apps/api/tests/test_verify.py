import asyncio

from rag_service.generation import generate_answer
from rag_service.model_config import ModelEntry
from rag_service.retrieve import EvidenceChunk
from rag_service.verify import verify_answer


def _evidence() -> list[EvidenceChunk]:
    return [
        EvidenceChunk(
            id="chunk-1",
            source_name="paper.pdf",
            page_no=2,
            text="Hybrid retrieval improved recall in the evaluation.",
            distance=0.1,
            passage="Hybrid retrieval improved recall in the evaluation.",
        )
    ]


def test_fake_citation_requires_fallback() -> None:
    result = verify_answer("A fabricated fact [99].", _evidence())

    assert result.verified is False
    assert result.fallback_required is True
    assert result.answer == ""


def test_generation_falls_back_to_extractive_for_fake_citation(
    monkeypatch,
) -> None:
    evidence = _evidence()
    monkeypatch.setattr(
        "rag_service.generation.retrieve_evidence",
        lambda *args, **kwargs: evidence,
    )

    class FakeProvider:
        async def chat(self, messages, model, temperature=0.2):
            return "A fabricated fact [99]."

    monkeypatch.setattr(
        "rag_service.generation.create_provider",
        lambda *args, **kwargs: FakeProvider(),
    )

    model = ModelEntry(
        id="model-1",
        provider="openai",
        model_name="test-model",
        base_url="http://localhost:9999",
        is_local=False,
        api_key="test-key",
    )

    response = asyncio.run(generate_answer("question", None, model))

    assert response.verified is False
    assert "fabricated fact" not in response.answer.lower()
    assert response.citations
    assert "Hybrid retrieval" in response.answer
