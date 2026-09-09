import csv
import json
from pathlib import Path

from alembic import command
from alembic.config import Config
from sqlalchemy import text

from src.db.engine import get_engine
from src.events.models import EventCreate
from src.metrics.models import MetricEventCreate
from src.seed.runs_fixture import run_fixtures

ROOT = Path(__file__).parents[2]


def seed() -> None:
    command.upgrade(Config(str(ROOT / "alembic.ini")), "head")
    engine = get_engine()
    with (Path(__file__).parent / "sample-events.csv").open(newline="") as source:
        events = [EventCreate.model_validate(row) for row in csv.DictReader(source)]
    with (Path(__file__).parent / "sample-metrics.csv").open(newline="") as source:
        metric_events = [MetricEventCreate.model_validate(row) for row in csv.DictReader(source)]
    with engine.begin() as connection:
        connection.execute(
            text(
                "TRUNCATE dashboards, metric_events, rejected_rows, import_runs, events "
                "RESTART IDENTITY CASCADE"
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
            text("""INSERT INTO metric_events
            (id, external_id, occurred_at, metric, value, channel, region)
            VALUES (:id, :external_id, :occurred_at, :metric, :value, :channel, :region)"""),
            [
                {"id": f"seed-metric-{index:04d}", **event.model_dump()}
                for index, event in enumerate(metric_events, start=1)
            ],
        )
        connection.execute(
            text("""INSERT INTO dashboards
            (id, name, description, start_at, end_at, compare, channel, region, layout, version)
            VALUES (:id, :name, :description, :start, :end, 'previous_period', :channel,
                    :region, CAST(:layout AS jsonb), 1)"""),
            [
                {
                    "id": "dashboard-executive",
                    "name": "Executive pulse",
                    "description": "Sessions, signups, orders, and revenue across every channel",
                    "start": "2026-07-31T00:00:00Z",
                    "end": "2026-08-29T23:59:59Z",
                    "channel": None,
                    "region": None,
                    "layout": json.dumps(["sessions", "signups", "orders", "revenue"]),
                },
                {
                    "id": "dashboard-acquisition",
                    "name": "Organic acquisition",
                    "description": "The organic path from sessions to completed orders",
                    "start": "2026-07-31T00:00:00Z",
                    "end": "2026-08-29T23:59:59Z",
                    "channel": "organic",
                    "region": None,
                    "layout": json.dumps(["sessions", "signups", "orders", "revenue"]),
                },
                {
                    "id": "dashboard-north",
                    "name": "North revenue review",
                    "description": "Commercial activity for the north operating region",
                    "start": "2026-07-31T00:00:00Z",
                    "end": "2026-08-29T23:59:59Z",
                    "channel": None,
                    "region": "north",
                    "layout": json.dumps(["revenue", "orders", "signups", "sessions"]),
                },
            ],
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
    print(
        f"seeded {len(events)} events, {len(metric_events)} metric events, "
        f"{len(run_fixtures())} runs, and 3 dashboards"
    )


if __name__ == "__main__":
    seed()
