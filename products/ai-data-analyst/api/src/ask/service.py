import hashlib
import json
import math
from collections.abc import Iterable, Sequence
from datetime import UTC, datetime
from typing import Literal, Protocol, TypedDict
from uuid import uuid4

from sqlalchemy import Engine, text
from sqlalchemy.engine import RowMapping

from src.ask.models import AnswerPoint, AskAnswer, GroundingCitation
from src.events.models import EventFilters


class GlossaryEntry(TypedDict):
    id: str
    term: str
    definition: str
    measure: str
    aliases: tuple[str, ...]


GLOSSARY: tuple[GlossaryEntry, ...] = (
    {
        "id": "glossary-revenue",
        "term": "revenue",
        "definition": "The sum of accepted event value in source units.",
        "measure": "SUM(events.value)",
        "aliases": ("sales", "income", "value"),
    },
    {
        "id": "glossary-event",
        "term": "event",
        "definition": "One accepted source record with a timestamp, category, region, and value.",
        "measure": "COUNT(events.id)",
        "aliases": ("record", "observation"),
    },
    {
        "id": "glossary-accepted",
        "term": "accepted event",
        "definition": "A validated, non-duplicate event persisted by an import run.",
        "measure": "COUNT(events.id)",
        "aliases": ("accepted", "valid event"),
    },
    {
        "id": "glossary-category",
        "term": "category",
        "definition": "The seeded handoff, inspection, repair, or review classification.",
        "measure": "events.category",
        "aliases": ("type", "classification"),
    },
    {
        "id": "glossary-region",
        "term": "region",
        "definition": "The seeded north, south, or west operating area.",
        "measure": "events.region",
        "aliases": ("area", "territory"),
    },
    {
        "id": "glossary-volume",
        "term": "event volume",
        "definition": "The count of accepted events in a selected period.",
        "measure": "COUNT(events.id)",
        "aliases": ("volume", "activity", "how many"),
    },
    {
        "id": "glossary-average",
        "term": "average value",
        "definition": "Accepted event value divided by accepted event count.",
        "measure": "AVG(events.value)",
        "aliases": ("mean", "average revenue"),
    },
    {
        "id": "glossary-total",
        "term": "total value",
        "definition": "The sum of value across accepted events in the current filter context.",
        "measure": "SUM(events.value)",
        "aliases": ("total", "sum"),
    },
    {
        "id": "glossary-freshness",
        "term": "freshness",
        "definition": "The latest accepted event timestamp represented in a result.",
        "measure": "MAX(events.occurred_at)",
        "aliases": ("latest", "current through"),
    },
    {
        "id": "glossary-partial",
        "term": "partial period",
        "definition": "The final UTC time bucket may not represent a complete interval.",
        "measure": "date_trunc('day', events.occurred_at)",
        "aliases": ("incomplete period", "partial bucket"),
    },
)

SEEDED_QUESTIONS = (
    "How many events were recorded by category?",
    "How did event volume change over time?",
    "What is total revenue?",
    "What is average revenue per event?",
    "Which category has the most activity?",
    "How many accepted events are there?",
    "Show repair activity over time.",
    "Compare handoff and inspection activity.",
)

ALIASES = {
    alias: entry["term"] for entry in GLOSSARY for alias in (entry["term"], *entry["aliases"])
}


class AskRepository(Protocol):
    def summary(self, filters: EventFilters) -> dict[str, object]: ...
    def timeseries(self, filters: EventFilters, interval: str) -> list[dict[str, object]]: ...
    def breakdown(self, filters: EventFilters) -> list[dict[str, object]]: ...
    def ground(self, question: str) -> list[GroundingCitation]: ...
    def save_answer(self, answer: AskAnswer) -> None: ...


def deterministic_embed(value: str) -> list[float]:
    normalized = value.casefold()
    for alias, term in sorted(ALIASES.items(), key=lambda item: len(item[0]), reverse=True):
        normalized = normalized.replace(alias, term)
    vector = [0.0] * 12
    tokens = {token.strip(".,?!:;()") for token in normalized.split() if token.strip(".,?!:;()")}
    for token in tokens:
        digest = hashlib.sha256(token.encode()).digest()
        for index in range(12):
            vector[index] += (digest[index] / 255) * 2 - 1
    norm = math.sqrt(sum(item * item for item in vector)) or 1
    return [round(item / norm, 8) for item in vector]


def rank_glossary(
    question: str, entries: Iterable[GlossaryEntry] = GLOSSARY
) -> list[GroundingCitation]:
    target = deterministic_embed(question)
    ranked: list[GroundingCitation] = []
    question_lower = question.casefold()
    for entry in entries:
        source = deterministic_embed(" ".join((entry["term"], *entry["aliases"])))
        similarity = sum(left * right for left, right in zip(target, source, strict=True))
        if any(alias in question_lower for alias in (entry["term"], *entry["aliases"])):
            similarity = max(similarity, 0.96)
        ranked.append(
            GroundingCitation(
                glossary_id=entry["id"],
                term=entry["term"],
                definition=entry["definition"],
                measure=entry["measure"],
                similarity=round(max(0, min(1, similarity)), 4),
            )
        )
    return sorted(ranked, key=lambda item: (-item.similarity, item.glossary_id))[:2]


def build_answer(
    repository: AskRepository,
    question: str,
    *,
    answer_id: str | None = None,
    created_at: datetime | None = None,
) -> AskAnswer:
    normalized = question.casefold().strip()
    citations = repository.ground(question)
    filters = EventFilters(category="repair" if "repair" in normalized else None)
    chart_type: Literal["bar", "line", "metric", "none"]
    if not _supported(normalized):
        answer = AskAnswer(
            id=answer_id or f"ask-{uuid4()}",
            question=question,
            status="unanswerable",
            narrative=(
                "I can't ground this question in the accepted event record or the metric "
                "glossary. Try asking about event volume, categories, revenue, or average value."
            ),
            query_text="No query ran: no supported glossary measure resolved.",
            chart_type="none",
            data=[],
            citations=[],
            created_at=created_at or datetime.now(UTC),
        )
        repository.save_answer(answer)
        return answer

    if "over time" in normalized or "change" in normalized or "trend" in normalized:
        rows = repository.timeseries(filters, "day")
        points = [
            AnswerPoint(
                label=str(row["bucket"])[:10],
                value=_number(row["eventCount"]),
                note="Partial UTC day" if row.get("partial") else None,
            )
            for row in rows
        ]
        category_clause = " WHERE category = 'repair'" if filters.category else ""
        query_text = (
            "SELECT date_trunc('day', occurred_at), COUNT(*) FROM events"
            f"{category_clause} GROUP BY 1 ORDER BY 1"
        )
        total = sum(point.value for point in points)
        narrative = (
            f"The series contains {total:,.0f} accepted events across {len(points)} UTC day "
            "buckets. The final bucket is marked partial."
        )
        chart_type = "line"
    elif "category" in normalized or "handoff" in normalized or "inspection" in normalized:
        rows = repository.breakdown(EventFilters())
        if "handoff" in normalized and "inspection" in normalized:
            rows = [row for row in rows if row["category"] in {"handoff", "inspection"}]
        points = [
            AnswerPoint(label=str(row["category"]), value=_number(row["eventCount"]))
            for row in rows
        ]
        query_text = "SELECT category, COUNT(*) FROM events GROUP BY category ORDER BY category"
        leader = max(
            points, key=lambda point: point.value, default=AnswerPoint(label="none", value=0)
        )
        narrative = (
            f"{leader.label.title()} is highest at {leader.value:,.0f} accepted events. "
            "The chart and table use the same grouped result."
        )
        chart_type = "bar"
    else:
        summary = repository.summary(EventFilters())
        if "average" in normalized or "mean" in normalized:
            value = _number(summary["averageValue"])
            label = "Average revenue"
            query_text = "SELECT AVG(value) FROM events"
            narrative = f"Average revenue is {value:,.1f} source units per accepted event."
        elif "revenue" in normalized or "total value" in normalized or "sales" in normalized:
            value = _number(summary["totalValue"])
            label = "Total revenue"
            query_text = "SELECT SUM(value) FROM events"
            narrative = (
                f"Total revenue is {value:,.1f} source units across "
                f"{int(_number(summary['eventCount'])):,} accepted events."
            )
        else:
            value = _number(summary["eventCount"])
            label = "Accepted events"
            query_text = "SELECT COUNT(*) FROM events"
            narrative = f"The accepted event record contains {value:,.0f} events."
        points = [AnswerPoint(label=label, value=value)]
        chart_type = "metric"

    answer = AskAnswer(
        id=answer_id or f"ask-{uuid4()}",
        question=question,
        status="complete",
        narrative=narrative,
        query_text=query_text,
        chart_type=chart_type,
        data=points,
        citations=citations,
        created_at=created_at or datetime.now(UTC),
    )
    repository.save_answer(answer)
    return answer


def _supported(question: str) -> bool:
    terms = (
        "event",
        "activity",
        "volume",
        "category",
        "handoff",
        "inspection",
        "repair",
        "review",
        "revenue",
        "sales",
        "value",
        "average",
        "mean",
    )
    return any(term in question for term in terms)


def _number(value: object) -> float:
    if isinstance(value, int | float):
        return float(value)
    raise TypeError("Aggregate result must be numeric")


def postgres_ground(engine: Engine, question: str) -> list[GroundingCitation]:
    encoded = json.dumps(deterministic_embed(question), separators=(",", ":"))
    statement = text(
        """SELECT id, term, definition, measure,
        GREATEST(0, LEAST(1, metric_similarity(embedding, :embedding))) AS similarity
        FROM metric_glossary ORDER BY similarity DESC, id LIMIT 2"""
    )
    with engine.connect() as connection:
        rows = connection.execute(statement, {"embedding": encoded}).mappings().all()
    return [
        GroundingCitation(
            glossary_id=str(row["id"]),
            term=str(row["term"]),
            definition=str(row["definition"]),
            measure=str(row["measure"]),
            similarity=round(float(row["similarity"]), 4),
        )
        for row in rows
    ]


def postgres_save_answer(engine: Engine, answer: AskAnswer) -> None:
    with engine.begin() as connection:
        connection.execute(
            text(
                """INSERT INTO analysis_answers
                (id, question, status, narrative, query_text, chart_type,
                 chart_data, citations, created_at)
                VALUES (:id, :question, :status, :narrative, :query_text, :chart_type,
                CAST(:chart_data AS jsonb), CAST(:citations AS jsonb), :created_at)
                ON CONFLICT (id) DO UPDATE SET narrative=EXCLUDED.narrative,
                query_text=EXCLUDED.query_text, chart_data=EXCLUDED.chart_data,
                citations=EXCLUDED.citations"""
            ),
            {
                "id": answer.id,
                "question": answer.question,
                "status": answer.status,
                "narrative": answer.narrative,
                "query_text": answer.query_text,
                "chart_type": answer.chart_type,
                "chart_data": json.dumps([item.model_dump(mode="json") for item in answer.data]),
                "citations": json.dumps(
                    [item.model_dump(mode="json") for item in answer.citations]
                ),
                "created_at": answer.created_at,
            },
        )


def postgres_get_answer(engine: Engine, answer_id: str) -> AskAnswer | None:
    with engine.connect() as connection:
        row = (
            connection.execute(
                text("SELECT * FROM analysis_answers WHERE id=:id"), {"id": answer_id}
            )
            .mappings()
            .one_or_none()
        )
    return _answer_from_row(row) if row else None


def postgres_list_answers(engine: Engine) -> list[AskAnswer]:
    with engine.connect() as connection:
        rows = (
            connection.execute(text("SELECT * FROM analysis_answers ORDER BY created_at DESC, id"))
            .mappings()
            .all()
        )
    return [_answer_from_row(row) for row in rows]


def _answer_from_row(row: RowMapping) -> AskAnswer:
    created_at = row["created_at"]
    if isinstance(created_at, datetime):
        created_at = created_at.astimezone(UTC)
    return AskAnswer.model_validate(
        {
            "id": row["id"],
            "question": row["question"],
            "status": row["status"],
            "narrative": row["narrative"],
            "query_text": row["query_text"],
            "chart_type": row["chart_type"],
            "data": row["chart_data"],
            "citations": row["citations"],
            "created_at": created_at,
        }
    )


def stream_events(answer: AskAnswer) -> Sequence[str]:
    pieces = answer.narrative.split()
    midpoint = max(1, len(pieces) // 2)
    events = [
        _sse("status", {"state": "grounding", "message": "Resolving metric glossary"}),
        _sse("status", {"state": "querying", "message": "Running bounded aggregate query"}),
        _sse("token", {"text": " ".join(pieces[:midpoint]) + " "}),
        _sse("token", {"text": " ".join(pieces[midpoint:])}),
        _sse("answer", answer.model_dump(mode="json", by_alias=True)),
    ]
    return events


def _sse(event: str, payload: object) -> str:
    return f"event: {event}\ndata: {json.dumps(payload, separators=(',', ':'))}\n\n"
