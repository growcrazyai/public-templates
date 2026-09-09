import csv
import json
from pathlib import Path

from alembic import command
from alembic.config import Config
from sqlalchemy import text

from src.budgets.service import ALL_CATEGORIES
from src.db.engine import get_engine
from src.events.models import EventCreate, TransactionCreate
from src.seed.runs_fixture import run_fixtures

ROOT = Path(__file__).parents[2]


def seed() -> None:
    command.upgrade(Config(str(ROOT / "alembic.ini")), "head")
    engine = get_engine()
    with (Path(__file__).parent / "sample-events.csv").open(newline="") as source:
        events = [EventCreate.model_validate(row) for row in csv.DictReader(source)]
    with (Path(__file__).parent / "sample-transactions.csv").open(newline="") as source:
        transactions = [TransactionCreate.model_validate(row) for row in csv.DictReader(source)]
    with engine.begin() as connection:
        connection.execute(
            text(
                "TRUNCATE budgets, transactions, rejected_rows, import_runs, events "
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
            text("""INSERT INTO transactions
            (id, external_id, posted_on, category, amount, account)
            VALUES (:id, :external_id, :date, :category, :amount, :account)"""),
            [
                {"id": f"seed-transaction-{index:04d}", **transaction.model_dump()}
                for index, transaction in enumerate(transactions, start=1)
            ],
        )
        monthly_targets = {
            "salary": 25_000,
            "consulting": 5_000,
            "housing": 9_500,
            "groceries": 1_500,
            "transport": 900,
            "utilities": 1_300,
            "insurance": 850,
            "software": 700,
            "travel": 1_800,
        }
        months = [
            "2025-09",
            "2025-10",
            "2025-11",
            "2025-12",
            "2026-01",
            "2026-02",
            "2026-03",
            "2026-04",
            "2026-05",
            "2026-06",
            "2026-07",
            "2026-08",
        ]
        connection.execute(
            text("""INSERT INTO budgets (month, category, amount, version)
            VALUES (:month, :category, :amount, 1)"""),
            [
                {
                    "month": month,
                    "category": category,
                    "amount": monthly_targets[category],
                }
                for month in months
                for category in ALL_CATEGORIES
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
        f"seeded {len(events)} events, {len(transactions)} transactions, "
        f"{len(run_fixtures())} runs, and {len(months) * len(ALL_CATEGORIES)} budgets"
    )


if __name__ == "__main__":
    seed()
