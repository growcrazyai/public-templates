import json
from datetime import UTC, datetime
from typing import Any

from sqlalchemy import Engine, text

from src.runs.models import RejectedRow, RunDetail, RunPublic


def list_runs(engine: Engine) -> list[RunPublic]:
    with engine.connect() as connection:
        rows = (
            connection.execute(text("SELECT * FROM import_runs ORDER BY started_at DESC LIMIT 50"))
            .mappings()
            .all()
        )
    return [RunPublic.model_validate(_run_values(row)) for row in rows]


def get_run(engine: Engine, run_id: str) -> RunDetail | None:
    with engine.connect() as connection:
        row = (
            connection.execute(text("SELECT * FROM import_runs WHERE id=:id"), {"id": run_id})
            .mappings()
            .one_or_none()
        )
        if not row:
            return None
        rejected = (
            connection.execute(
                text(
                    """SELECT row_number, field, code, message, raw FROM rejected_rows
                    WHERE run_id=:id ORDER BY row_number"""
                ),
                {"id": run_id},
            )
            .mappings()
            .all()
        )
    values = _run_values(row)
    values["rejected_rows"] = [RejectedRow.model_validate(dict(item)) for item in rejected]
    return RunDetail.model_validate(values)


def retry_run(engine: Engine, run_id: str) -> RunDetail | None:
    if not get_run(engine, run_id):
        return None
    now = datetime.now(UTC)
    with engine.begin() as connection:
        connection.execute(
            text("UPDATE import_runs SET status='retrying', completed_at=:at WHERE id=:id"),
            {"id": run_id, "at": now},
        )
    return get_run(engine, run_id)


def _run_values(row: Any) -> dict[str, object]:
    values = dict(row)
    stages = values.get("stages", [])
    values["stages"] = json.loads(stages) if isinstance(stages, str) else stages
    return values
