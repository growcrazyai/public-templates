from collections import defaultdict
from datetime import UTC, datetime, timedelta

from sqlalchemy import Engine

from src.aggregates.service import sql_metric_measure
from src.metrics.models import (
    Comparison,
    MetricEventPublic,
    MetricFilters,
    MetricName,
)

METRIC_UNITS: dict[MetricName, str] = {
    "sessions": "sessions",
    "signups": "signups",
    "orders": "orders",
    "revenue": "USD",
}


def comparison_period(
    start: datetime | None, end: datetime | None, compare: Comparison
) -> tuple[datetime | None, datetime | None]:
    if compare == "none" or start is None or end is None:
        return None, None
    previous_end = start - timedelta(seconds=1)
    return previous_end - (end - start), previous_end


def memory_metric_aggregate(
    events: list[MetricEventPublic],
    metric: MetricName,
    filters: MetricFilters,
    compare: Comparison,
) -> dict[str, object]:
    current = _memory_filter(events, metric, filters)
    comparison_start, comparison_end = comparison_period(filters.start, filters.end, compare)
    previous = (
        _memory_filter(
            events,
            metric,
            filters.model_copy(update={"start": comparison_start, "end": comparison_end}),
        )
        if comparison_start and comparison_end
        else []
    )
    return _payload(metric, current, previous, filters, comparison_start, comparison_end)


def sql_metric_aggregate(
    engine: Engine,
    metric: MetricName,
    filters: MetricFilters,
    compare: Comparison,
) -> dict[str, object]:
    comparison_start, comparison_end = comparison_period(filters.start, filters.end, compare)
    total, daily, channels = sql_metric_measure(
        engine, metric, filters.start, filters.end, filters.channel, filters.region
    )
    previous_total = (
        sql_metric_measure(
            engine,
            metric,
            comparison_start,
            comparison_end,
            filters.channel,
            filters.region,
        )[0]
        if comparison_start and comparison_end
        else None
    )
    return _payload_from_values(
        metric,
        total,
        previous_total,
        daily,
        channels,
        filters,
        comparison_start,
        comparison_end,
    )


def _payload(
    metric: MetricName,
    current: list[MetricEventPublic],
    previous: list[MetricEventPublic],
    filters: MetricFilters,
    comparison_start: datetime | None,
    comparison_end: datetime | None,
) -> dict[str, object]:
    total = round(sum(item.value for item in current), 4)
    previous_total = round(sum(item.value for item in previous), 4) if comparison_start else None
    daily: dict[str, float] = defaultdict(float)
    channels: dict[str, float] = defaultdict(float)
    for item in current:
        daily[item.occurred_at.astimezone(UTC).strftime("%Y-%m-%d")] += item.value
        channels[item.channel] += item.value
    return _payload_from_values(
        metric,
        total,
        previous_total,
        daily,
        channels,
        filters,
        comparison_start,
        comparison_end,
    )


def _payload_from_values(
    metric: MetricName,
    total: float,
    previous_total: float | None,
    daily: dict[str, float],
    channels: dict[str, float],
    filters: MetricFilters,
    comparison_start: datetime | None,
    comparison_end: datetime | None,
) -> dict[str, object]:
    delta = None
    if previous_total is not None:
        delta = (
            round(((total - previous_total) / previous_total) * 100, 4) if previous_total else None
        )
    points = [
        {"bucket": bucket, "value": round(value, 4), "partial": False}
        for bucket, value in sorted(daily.items())
    ]
    if points:
        points[-1]["partial"] = True
    return {
        "metric": metric,
        "unit": METRIC_UNITS[metric],
        "total": total,
        "previousTotal": previous_total,
        "deltaPercentage": delta,
        "points": points,
        "breakdown": [
            {"dimension": channel, "value": round(channels[channel], 4)}
            for channel in sorted(channels)
        ],
        "period": {
            "start": _iso(filters.start),
            "end": _iso(filters.end),
            "comparisonStart": _iso(comparison_start),
            "comparisonEnd": _iso(comparison_end),
            "bucketTimezone": "UTC",
            "interval": "day",
        },
    }


def _memory_filter(
    events: list[MetricEventPublic], metric: MetricName, filters: MetricFilters
) -> list[MetricEventPublic]:
    return [
        item
        for item in events
        if item.metric == metric
        and (filters.start is None or item.occurred_at >= filters.start)
        and (filters.end is None or item.occurred_at <= filters.end)
        and (filters.channel is None or item.channel == filters.channel)
        and (filters.region is None or item.region == filters.region)
    ]


def _iso(value: datetime | None) -> str | None:
    return value.astimezone(UTC).isoformat().replace("+00:00", "Z") if value else None
