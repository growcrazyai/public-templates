import hashlib
import json
from collections import Counter
from datetime import UTC
from typing import Any

import polars as pl
from sqlalchemy import Engine, text

from src.envelope import ApiModel
from src.events.models import EventFilters, EventPublic

CATEGORIES = ("handoff", "inspection", "repair", "review")


class Summary(ApiModel):
    event_count: int
    total_value: float
    average_value: float
    freshness_at: str | None


class SummaryEnvelope(ApiModel):
    data: Summary


class TimeseriesPoint(ApiModel):
    bucket: str
    event_count: int
    partial: bool


class TimeseriesMeta(ApiModel):
    bucket_timezone: str
    interval: str
    unit: str


class TimeseriesEnvelope(ApiModel):
    data: list[TimeseriesPoint]
    meta: TimeseriesMeta


class BreakdownPoint(ApiModel):
    category: str
    event_count: int


class BreakdownMeta(ApiModel):
    unit: str


class BreakdownEnvelope(ApiModel):
    data: list[BreakdownPoint]
    meta: BreakdownMeta


def strong_etag(payload: object) -> str:
    encoded = json.dumps(payload, sort_keys=True, separators=(",", ":"), default=str).encode()
    return f'"{hashlib.sha256(encoded).hexdigest()}"'


def memory_summary(events: list[EventPublic]) -> dict[str, object]:
    if not events:
        return {"eventCount": 0, "totalValue": 0.0, "averageValue": 0.0, "freshnessAt": None}
    frame = pl.DataFrame(
        {
            "value": [item.value for item in events],
            "occurred_at": [item.occurred_at for item in events],
        }
    )
    values = frame.select(
        pl.len().alias("count"),
        pl.col("value").sum().alias("total"),
        pl.col("value").mean().alias("average"),
        pl.col("occurred_at").max().alias("freshness"),
    ).row(0, named=True)
    freshness = values["freshness"]
    return {
        "eventCount": values["count"],
        "totalValue": round(float(values["total"]), 4),
        "averageValue": round(float(values["average"]), 4),
        "freshnessAt": freshness.isoformat().replace("+00:00", "Z"),
    }


def memory_timeseries(events: list[EventPublic], interval: str) -> list[dict[str, object]]:
    expression = {"day": "%Y-%m-%d", "week": "%G-W%V", "month": "%Y-%m"}[interval]
    buckets: Counter[str] = Counter(item.occurred_at.strftime(expression) for item in events)
    result = [
        {"bucket": bucket, "eventCount": count, "partial": False}
        for bucket, count in sorted(buckets.items())
    ]
    if result:
        result[-1]["partial"] = True
    return result


def memory_breakdown(events: list[EventPublic]) -> list[dict[str, object]]:
    buckets: Counter[str] = Counter(item.category for item in events)
    return [{"category": category, "eventCount": buckets[category]} for category in CATEGORIES]


def sql_summary(engine: Engine, filters: EventFilters) -> dict[str, object]:
    where, params = _sql_filters(filters)
    statement = text(
        f"""SELECT COUNT(*) AS event_count, COALESCE(SUM(value), 0) AS total_value,
        COALESCE(AVG(value), 0) AS average_value, MAX(occurred_at) AS freshness_at
        FROM events {where}"""
    )
    with engine.connect() as connection:
        row = connection.execute(statement, params).mappings().one()
    freshness = row["freshness_at"]
    return {
        "eventCount": row["event_count"],
        "totalValue": round(float(row["total_value"]), 4),
        "averageValue": round(float(row["average_value"]), 4),
        "freshnessAt": freshness.astimezone(UTC).isoformat().replace("+00:00", "Z")
        if freshness
        else None,
    }


def sql_timeseries(engine: Engine, filters: EventFilters, interval: str) -> list[dict[str, object]]:
    where, params = _sql_filters(filters)
    params["interval"] = interval
    statement = text(
        f"""SELECT date_trunc(:interval, occurred_at AT TIME ZONE 'UTC') AS bucket,
        COUNT(*) AS event_count FROM events {where} GROUP BY bucket ORDER BY bucket"""
    )
    with engine.connect() as connection:
        rows = connection.execute(statement, params).mappings().all()
    result = [
        {
            "bucket": row["bucket"].replace(tzinfo=UTC).isoformat().replace("+00:00", "Z"),
            "eventCount": row["event_count"],
            "partial": False,
        }
        for row in rows
    ]
    if result:
        result[-1]["partial"] = True
    return result


def sql_breakdown(engine: Engine, filters: EventFilters) -> list[dict[str, object]]:
    where, params = _sql_filters(filters)
    statement = text(
        f"""SELECT category, COUNT(*) AS event_count FROM events {where}
        GROUP BY category ORDER BY category"""
    )
    with engine.connect() as connection:
        rows = connection.execute(statement, params).mappings().all()
    counts = {str(row["category"]): int(row["event_count"]) for row in rows}
    return [
        {"category": category, "eventCount": counts.get(category, 0)} for category in CATEGORIES
    ]


def sql_metric_measure(
    engine: Engine,
    measure: str,
    start: object | None,
    end: object | None,
    channel: str | None,
    region: str | None,
) -> tuple[float, dict[str, float], dict[str, float]]:
    if measure not in {"sessions", "signups", "orders", "revenue"}:
        raise ValueError("unsupported metric measure")
    clauses = ["metric = :measure"]
    params: dict[str, Any] = {"measure": measure}
    for field, value in (("start", start), ("end", end), ("channel", channel), ("region", region)):
        if value is None:
            continue
        column = "occurred_at" if field in {"start", "end"} else field
        operator = ">=" if field == "start" else "<=" if field == "end" else "="
        clauses.append(f"{column} {operator} :{field}")
        params[field] = value
    where = " AND ".join(clauses)
    with engine.connect() as connection:
        total = float(
            connection.execute(
                text(f"SELECT COALESCE(SUM(value), 0) FROM metric_events WHERE {where}"), params
            ).scalar_one()
        )
        daily_rows = (
            connection.execute(
                text(
                    "SELECT (occurred_at AT TIME ZONE 'UTC')::date AS bucket, SUM(value) AS value "
                    f"FROM metric_events WHERE {where} GROUP BY bucket ORDER BY bucket"
                ),
                params,
            )
            .mappings()
            .all()
        )
        channel_rows = (
            connection.execute(
                text(
                    "SELECT channel, SUM(value) AS value FROM metric_events "
                    f"WHERE {where} GROUP BY channel ORDER BY channel"
                ),
                params,
            )
            .mappings()
            .all()
        )
    return (
        round(total, 4),
        {str(row["bucket"]): round(float(row["value"]), 4) for row in daily_rows},
        {str(row["channel"]): round(float(row["value"]), 4) for row in channel_rows},
    )


def _sql_filters(filters: EventFilters) -> tuple[str, dict[str, Any]]:
    clauses: list[str] = []
    params: dict[str, Any] = {}
    for field in ("start", "end", "category", "region"):
        value = getattr(filters, field)
        if value is None:
            continue
        column = "occurred_at" if field in {"start", "end"} else field
        operator = ">=" if field == "start" else "<=" if field == "end" else "="
        clauses.append(f"{column} {operator} :{field}")
        params[field] = value
    if filters.query:
        clauses.append("name ILIKE :query")
        params["query"] = f"%{filters.query}%"
    return ("WHERE " + " AND ".join(clauses) if clauses else "", params)
