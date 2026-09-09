import csv
import json
from datetime import UTC, datetime, timedelta
from pathlib import Path

from alembic import command
from alembic.config import Config
from sqlalchemy import text

from src.ask.service import GLOSSARY, SEEDED_QUESTIONS, build_answer, deterministic_embed
from src.db.engine import PostgresRepository, get_engine
from src.events.models import EventCreate
from src.seed.runs_fixture import run_fixtures

ROOT = Path(__file__).parents[2]


def seed() -> None:
    command.upgrade(Config(str(ROOT / "alembic.ini")), "head")
    engine = get_engine()
    with (Path(__file__).parent / "sample-events.csv").open(newline="") as source:
        events = [EventCreate.model_validate(row) for row in csv.DictReader(source)]
    with engine.begin() as connection:
        connection.execute(
            text(
                "TRUNCATE analysis_answers, metric_glossary, rejected_rows, "
                "import_runs, events RESTART IDENTITY CASCADE"
            )
        )
        connection.execute(
            text("""INSERT INTO events (id, external_id, occurred_at, name, category, region, value)
            VALUES (:id, :external_id, :occurred_at, :name, :category, :region, :value)"""),
            [
                {"id": f"seed-event-{index:04d}", **event.model_dump()}
                for index, event in enumerate(events, start=1)
            ],
        )
        for run in run_fixtures():
            connection.execute(
                text("""INSERT INTO import_runs
                (id, idempotency_key, file_name, status, total_count, accepted_count,
                 rejected_count, duplicate_count, started_at, completed_at, stages)
                VALUES (:id, :idempotency_key, :file_name, :status, :total_count, :accepted_count,
                 :rejected_count, :duplicate_count, :started_at, :completed_at,
                 CAST(:stages AS jsonb))"""),
                {**run, "stages": json.dumps(run["stages"])},
            )
        connection.execute(
            text("""INSERT INTO rejected_rows (run_id, row_number, field, code, message, raw)
            VALUES ('seed-run-4', :row_number, :field, :code, :message, CAST(:raw AS jsonb))"""),
            [
                {
                    "row_number": 12,
                    "field": "occurred_at",
                    "code": "invalid_datetime",
                    "message": "Use an ISO 8601 timestamp",
                    "raw": '{"occurred_at":"yesterday"}',
                },
                {
                    "row_number": 19,
                    "field": "value",
                    "code": "invalid_number",
                    "message": "Use a non-negative number",
                    "raw": '{"value":"-4"}',
                },
                {
                    "row_number": 24,
                    "field": "category",
                    "code": "invalid_value",
                    "message": "Use a supported category",
                    "raw": '{"category":"unknown"}',
                },
                {
                    "row_number": 31,
                    "field": "region",
                    "code": "invalid_value",
                    "message": "Use a supported region",
                    "raw": '{"region":"east"}',
                },
                {
                    "row_number": 41,
                    "field": "external_id",
                    "code": "missing_value",
                    "message": "Supply a source identifier",
                    "raw": '{"external_id":""}',
                },
            ],
        )
        connection.execute(
            text(
                """INSERT INTO metric_glossary
                (id, term, definition, measure, aliases, embedding)
                VALUES (:id, :term, :definition, :measure, CAST(:aliases AS jsonb),
                CAST(:embedding AS vector))"""
            ),
            [
                {
                    **entry,
                    "aliases": json.dumps(entry["aliases"]),
                    "embedding": json.dumps(
                        deterministic_embed(" ".join((entry["term"], *entry["aliases"])))
                    ),
                }
                for entry in GLOSSARY
            ],
        )
    repository = PostgresRepository(engine)
    seeded_at = datetime(2026, 9, 3, 9, 0, tzinfo=UTC)
    for index, question in enumerate(SEEDED_QUESTIONS, start=1):
        build_answer(
            repository,
            question,
            answer_id=f"ask-{index:03d}",
            created_at=seeded_at - timedelta(hours=index),
        )
    print(
        f"seeded {len(events)} events, {len(run_fixtures())} runs, "
        f"{len(GLOSSARY)} glossary entries, and {len(SEEDED_QUESTIONS)} answers"
    )


if __name__ == "__main__":
    seed()
