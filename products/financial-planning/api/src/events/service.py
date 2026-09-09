import base64
import json
from datetime import date, datetime
from typing import Any

from sqlalchemy import Engine, text

from src.errors import AppError
from src.events.models import EventPublic, EventQuery, TransactionPublic, TransactionQuery

SORTS = {
    "newest": ("occurred_at", "DESC"),
    "oldest": ("occurred_at", "ASC"),
    "value_desc": ("value", "DESC"),
    "value_asc": ("value", "ASC"),
}
TRANSACTION_SORTS = {
    "newest": ("posted_on", "DESC"),
    "oldest": ("posted_on", "ASC"),
    "amount_desc": ("amount", "DESC"),
    "amount_asc": ("amount", "ASC"),
}


def list_events(engine: Engine, query: EventQuery) -> tuple[list[EventPublic], str | None]:
    column, direction = SORTS[query.sort]
    clauses, params = _filters(query)
    if query.cursor:
        raw_cursor_value, cursor_id = _decode_cursor(query.cursor)
        cursor_value: object
        if query.sort.startswith("value"):
            cursor_value = float(raw_cursor_value)
        else:
            cursor_value = datetime.fromisoformat(str(raw_cursor_value))
        operator = "<" if direction == "DESC" else ">"
        clauses.append(
            f"({column} {operator} :cursor_value OR ({column} = :cursor_value AND id > :cursor_id))"
        )
        params.update(cursor_value=cursor_value, cursor_id=cursor_id)
    where = "WHERE " + " AND ".join(clauses) if clauses else ""
    statement = text(
        f"""SELECT id, external_id, occurred_at, name, category, region, value
        FROM events {where} ORDER BY {column} {direction}, id ASC LIMIT :limit"""
    )
    params["limit"] = query.limit + 1
    with engine.connect() as connection:
        rows = connection.execute(statement, params).mappings().all()
    has_more = len(rows) > query.limit
    page = rows[: query.limit]
    items = [EventPublic.model_validate(dict(row)) for row in page]
    next_cursor = None
    if has_more and page:
        next_cursor = _encode_cursor(page[-1][column], str(page[-1]["id"]))
    return items, next_cursor


def get_event(engine: Engine, event_id: str) -> EventPublic | None:
    with engine.connect() as connection:
        row = (
            connection.execute(
                text("""SELECT id, external_id, occurred_at, name, category, region, value
            FROM events WHERE id=:id"""),
                {"id": event_id},
            )
            .mappings()
            .one_or_none()
        )
    return EventPublic.model_validate(dict(row)) if row else None


def list_transactions(
    engine: Engine, query: TransactionQuery
) -> tuple[list[TransactionPublic], str | None]:
    column, direction = TRANSACTION_SORTS[query.sort]
    clauses: list[str] = []
    params: dict[str, Any] = {}
    for field in ("category", "account"):
        value = getattr(query, field)
        if value is not None:
            clauses.append(f"{field} = :{field}")
            params[field] = value
    if query.month:
        clauses.append("to_char(posted_on, 'YYYY-MM') = :month")
        params["month"] = query.month
    if query.start:
        clauses.append("posted_on >= :start")
        params["start"] = query.start
    if query.end:
        clauses.append("posted_on <= :end")
        params["end"] = query.end
    if query.cursor:
        raw_cursor_value, cursor_id = _decode_cursor(query.cursor)
        cursor_value: object = (
            float(raw_cursor_value)
            if query.sort.startswith("amount")
            else date.fromisoformat(str(raw_cursor_value))
        )
        operator = "<" if direction == "DESC" else ">"
        clauses.append(
            f"({column} {operator} :cursor_value OR ({column} = :cursor_value AND id > :cursor_id))"
        )
        params.update(cursor_value=cursor_value, cursor_id=cursor_id)
    where = "WHERE " + " AND ".join(clauses) if clauses else ""
    params["limit"] = query.limit + 1
    with engine.connect() as connection:
        rows = (
            connection.execute(
                text(
                    f"""SELECT id, external_id, posted_on AS date, category, amount, account
                FROM transactions {where} ORDER BY {column} {direction}, id ASC LIMIT :limit"""
                ),
                params,
            )
            .mappings()
            .all()
        )
    has_more = len(rows) > query.limit
    page = rows[: query.limit]
    items = [TransactionPublic.model_validate(dict(row)) for row in page]
    cursor_column = "date" if column == "posted_on" else column
    next_cursor = (
        _encode_cursor(page[-1][cursor_column], str(page[-1]["id"])) if has_more and page else None
    )
    return items, next_cursor


def get_transaction(engine: Engine, transaction_id: str) -> TransactionPublic | None:
    with engine.connect() as connection:
        row = (
            connection.execute(
                text(
                    """SELECT id, external_id, posted_on AS date, category, amount, account
                FROM transactions WHERE id=:id"""
                ),
                {"id": transaction_id},
            )
            .mappings()
            .one_or_none()
        )
    return TransactionPublic.model_validate(dict(row)) if row else None


def _filters(query: EventQuery) -> tuple[list[str], dict[str, Any]]:
    clauses: list[str] = []
    params: dict[str, Any] = {}
    for field in ("start", "end", "category", "region"):
        value = getattr(query, field)
        if value is None:
            continue
        column = "occurred_at" if field in {"start", "end"} else field
        operator = ">=" if field == "start" else "<=" if field == "end" else "="
        clauses.append(f"{column} {operator} :{field}")
        params[field] = value
    if query.query:
        clauses.append("name ILIKE :query")
        params["query"] = f"%{query.query}%"
    return clauses, params


def _encode_cursor(value: object, event_id: str) -> str:
    raw = json.dumps([str(value), event_id], separators=(",", ":")).encode()
    return base64.urlsafe_b64encode(raw).decode().rstrip("=")


def _decode_cursor(value: str) -> tuple[str | int | float, str]:
    try:
        padded = value + "=" * (-len(value) % 4)
        result = json.loads(base64.urlsafe_b64decode(padded))
        if (
            not isinstance(result, list)
            or len(result) != 2
            or not isinstance(result[0], (str, int, float))
            or not isinstance(result[1], str)
        ):
            raise ValueError("invalid cursor payload")
        return result[0], str(result[1])
    except (ValueError, IndexError, json.JSONDecodeError) as error:
        raise AppError(
            400, "validation_error", "Cursor is invalid", {"cursor": ["Invalid cursor"]}
        ) from error
