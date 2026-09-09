import json
from datetime import UTC, datetime
from typing import cast

from fastapi.testclient import TestClient

from src.ask.models import GroundingCitation
from src.ask.service import GLOSSARY, SEEDED_QUESTIONS, deterministic_embed
from src.db.engine import MemoryRepository
from src.events.models import Category, EventCreate


def seed_events(repository: MemoryRepository) -> None:
    fixtures: tuple[tuple[Category, float], ...] = (
        ("handoff", 40),
        ("inspection", 60),
        ("repair", 80),
        ("repair", 100),
    )
    repository.add_events(
        [
            EventCreate(
                external_id=f"question-{index}",
                occurred_at=datetime(2026, 8, index, tzinfo=UTC),
                name=f"Measured event {index}",
                category=category,
                region="north",
                value=value,
            )
            for index, (category, value) in enumerate(fixtures, start=1)
        ]
    )


def final_event(response_text: str) -> dict[str, object]:
    blocks = [block for block in response_text.split("\n\n") if block.startswith("event: answer")]
    return cast(
        dict[str, object],
        json.loads(next(line[6:] for line in blocks[-1].splitlines() if line.startswith("data: "))),
    )


def test_glossary_and_persisted_fixture_counts_are_exact() -> None:
    assert len(GLOSSARY) == 10
    assert len(SEEDED_QUESTIONS) == 8
    assert len({entry["id"] for entry in GLOSSARY}) == 10
    assert deterministic_embed("revenue") == deterministic_embed("sales")


def test_streamed_question_runs_aggregate_and_persists_grounded_answer(
    client: TestClient, repository: MemoryRepository
) -> None:
    seed_events(repository)
    response = client.post("/api/ask", json={"question": "What is total revenue?"})
    assert response.status_code == 200
    assert response.headers["content-type"].startswith("text/event-stream")
    assert "event: status" in response.text
    assert "event: token" in response.text
    answer = final_event(response.text)
    assert answer["status"] == "complete"
    assert answer["queryText"] == "SELECT SUM(value) FROM events"
    assert answer["data"] == [{"label": "Total revenue", "value": 280.0, "note": None}]
    citations = answer["citations"]
    assert isinstance(citations, list)
    assert any(item["term"] == "revenue" for item in citations)
    persisted = client.get(f"/api/ask/{answer['id']}")
    assert persisted.status_code == 200
    assert persisted.json()["data"] == answer


def test_unanswerable_provider_error_and_history_are_honest(
    client: TestClient, repository: MemoryRepository
) -> None:
    seed_events(repository)
    unknown = client.post("/api/ask", json={"question": "What colour is the office wall?"})
    answer = final_event(unknown.text)
    assert answer["status"] == "unanswerable"
    assert answer["data"] == []
    assert answer["citations"] == []
    assert "can't ground" in str(answer["narrative"])

    retry_question = "simulate provider error for revenue"
    failure = client.post("/api/ask", json={"question": retry_question})
    assert failure.status_code == 503
    assert failure.json()["error"]["code"] == "provider_error"

    recovered = client.post("/api/ask", json={"question": retry_question})
    assert recovered.status_code == 200
    assert final_event(recovered.text)["status"] == "complete"

    history = client.get("/api/ask").json()
    assert len(history["data"]) == 2
    assert history["pageInfo"] == {"nextCursor": None, "hasMore": False}
    assert isinstance(repository.ground("revenue")[0], GroundingCitation)
