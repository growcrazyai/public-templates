import json
from datetime import UTC, datetime
from uuid import uuid4

from psycopg.errors import UniqueViolation
from sqlalchemy import Engine, text
from sqlalchemy.exc import IntegrityError

from src.errors import AppError
from src.events.models import EventCreate
from src.metrics.models import MetricEventCreate
from src.runs.models import RejectedRow, RunDetail, RunStage


def ingest_events(
    engine: Engine,
    file_name: str,
    rows: list[EventCreate],
    rejected: list[RejectedRow],
    duplicates: int,
    idempotency_key: str,
) -> RunDetail:
    run_id = f"run-{uuid4()}"
    now = datetime.now(UTC)
    accepted = 0
    database_duplicates = 0
    try:
        with engine.begin() as connection:
            connection.execute(
                text("""INSERT INTO import_runs
                (id, idempotency_key, file_name, status, total_count, accepted_count,
                 rejected_count, duplicate_count, started_at, stages)
                VALUES (:id, :key, :file, 'processing', :total, 0, :rejected, :duplicates,
                        :started, CAST(:stages AS jsonb))"""),
                {
                    "id": run_id,
                    "key": idempotency_key,
                    "file": file_name,
                    "total": len(rows) + len(rejected) + duplicates,
                    "rejected": len(rejected),
                    "duplicates": duplicates,
                    "started": now,
                    "stages": json.dumps(
                        [
                            {"name": "Upload", "status": "complete"},
                            {"name": "Validate", "status": "complete"},
                            {"name": "Persist", "status": "active"},
                            {"name": "Aggregate", "status": "pending"},
                        ]
                    ),
                },
            )
            for row in rows:
                inserted = connection.execute(
                    text("""INSERT INTO events
                    (id, external_id, occurred_at, name, category, region, value)
                    VALUES (:id, :external_id, :occurred_at, :name, :category, :region, :value)
                    ON CONFLICT (external_id) DO NOTHING RETURNING id"""),
                    {"id": f"event-{uuid4()}", **row.model_dump()},
                ).scalar_one_or_none()
                if inserted is None:
                    database_duplicates += 1
                else:
                    accepted += 1
            for item in rejected:
                connection.execute(
                    text("""INSERT INTO rejected_rows
                    (run_id, row_number, field, code, message, raw)
                    VALUES (:run_id, :row_number, :field, :code, :message, CAST(:raw AS jsonb))"""),
                    {
                        "run_id": run_id,
                        **item.model_dump(exclude={"raw"}),
                        "raw": json.dumps(item.raw, sort_keys=True),
                    },
                )
            duplicate_count = duplicates + database_duplicates
            status = "partially-succeeded" if rejected or duplicate_count else "succeeded"
            stages = [
                {"name": name, "status": "complete", "at": now.isoformat()}
                for name in ("Upload", "Validate", "Persist", "Aggregate")
            ]
            connection.execute(
                text("""UPDATE import_runs SET status=:status, accepted_count=:accepted,
                duplicate_count=:duplicates, completed_at=:completed, stages=CAST(:stages AS jsonb)
                WHERE id=:id"""),
                {
                    "id": run_id,
                    "status": status,
                    "accepted": accepted,
                    "duplicates": duplicate_count,
                    "completed": now,
                    "stages": json.dumps(stages),
                },
            )
    except IntegrityError as error:
        if isinstance(error.orig, UniqueViolation):
            raise AppError(
                409, "idempotency_conflict", "This idempotency key was already used"
            ) from error
        raise
    return RunDetail(
        id=run_id,
        file_name=file_name,
        status=status,
        total_count=len(rows) + len(rejected) + duplicates,
        accepted_count=accepted,
        rejected_count=len(rejected),
        duplicate_count=duplicate_count,
        started_at=now,
        completed_at=now,
        stages=[RunStage(name=item["name"], status="complete", at=now) for item in stages],
        rejected_rows=rejected,
    )


def ingest_metric_events(
    engine: Engine,
    file_name: str,
    rows: list[MetricEventCreate],
    rejected: list[RejectedRow],
    duplicates: int,
    idempotency_key: str,
) -> RunDetail:
    run_id = f"run-{uuid4()}"
    now = datetime.now(UTC)
    accepted = 0
    database_duplicates = 0
    try:
        with engine.begin() as connection:
            connection.execute(
                text("""INSERT INTO import_runs
                (id, idempotency_key, file_name, status, total_count, accepted_count,
                 rejected_count, duplicate_count, started_at, stages)
                VALUES (:id, :key, :file, 'processing', :total, 0, :rejected, :duplicates,
                        :started, CAST(:stages AS jsonb))"""),
                {
                    "id": run_id,
                    "key": idempotency_key,
                    "file": file_name,
                    "total": len(rows) + len(rejected) + duplicates,
                    "rejected": len(rejected),
                    "duplicates": duplicates,
                    "started": now,
                    "stages": json.dumps(
                        [
                            {"name": "Upload", "status": "complete"},
                            {"name": "Validate", "status": "complete"},
                            {"name": "Persist", "status": "active"},
                            {"name": "Aggregate", "status": "pending"},
                        ]
                    ),
                },
            )
            for row in rows:
                inserted = connection.execute(
                    text("""INSERT INTO metric_events
                    (id, external_id, occurred_at, metric, value, channel, region)
                    VALUES (:id, :external_id, :occurred_at, :metric, :value, :channel, :region)
                    ON CONFLICT (external_id) DO NOTHING RETURNING id"""),
                    {"id": f"metric-event-{uuid4()}", **row.model_dump()},
                ).scalar_one_or_none()
                if inserted is None:
                    database_duplicates += 1
                else:
                    accepted += 1
            for item in rejected:
                connection.execute(
                    text("""INSERT INTO rejected_rows
                    (run_id, row_number, field, code, message, raw)
                    VALUES (:run_id, :row_number, :field, :code, :message, CAST(:raw AS jsonb))"""),
                    {
                        "run_id": run_id,
                        **item.model_dump(exclude={"raw"}),
                        "raw": json.dumps(item.raw, sort_keys=True),
                    },
                )
            duplicate_count = duplicates + database_duplicates
            status = "partially-succeeded" if rejected or duplicate_count else "succeeded"
            stages = [
                {"name": name, "status": "complete", "at": now.isoformat()}
                for name in ("Upload", "Validate", "Persist", "Aggregate")
            ]
            connection.execute(
                text("""UPDATE import_runs SET status=:status, accepted_count=:accepted,
                duplicate_count=:duplicates, completed_at=:completed, stages=CAST(:stages AS jsonb)
                WHERE id=:id"""),
                {
                    "id": run_id,
                    "status": status,
                    "accepted": accepted,
                    "duplicates": duplicate_count,
                    "completed": now,
                    "stages": json.dumps(stages),
                },
            )
    except IntegrityError as error:
        if isinstance(error.orig, UniqueViolation):
            raise AppError(
                409, "idempotency_conflict", "This idempotency key was already used"
            ) from error
        raise
    return RunDetail(
        id=run_id,
        file_name=file_name,
        status=status,
        total_count=len(rows) + len(rejected) + duplicates,
        accepted_count=accepted,
        rejected_count=len(rejected),
        duplicate_count=duplicate_count,
        started_at=now,
        completed_at=now,
        stages=[RunStage(name=item["name"], status="complete", at=now) for item in stages],
        rejected_rows=rejected,
    )
