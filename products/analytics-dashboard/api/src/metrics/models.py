from datetime import UTC, datetime
from typing import Literal

from pydantic import Field, field_serializer

from src.envelope import ApiModel

MetricName = Literal["sessions", "signups", "orders", "revenue"]
Channel = Literal["direct", "organic", "paid", "partner"]
MetricRegion = Literal["north", "south", "west"]
Comparison = Literal["none", "previous_period"]


class MetricEventCreate(ApiModel):
    external_id: str = Field(min_length=2, max_length=80)
    occurred_at: datetime
    metric: MetricName
    value: float = Field(ge=0, le=10_000_000)
    channel: Channel
    region: MetricRegion

    @field_serializer("occurred_at")
    def serialize_date(self, value: datetime) -> str:
        return value.astimezone(UTC).isoformat().replace("+00:00", "Z")


class MetricEventPublic(MetricEventCreate):
    id: str


class MetricFilters(ApiModel):
    start: datetime | None = None
    end: datetime | None = None
    channel: Channel | None = None
    region: MetricRegion | None = None


class MetricPoint(ApiModel):
    bucket: str
    value: float
    partial: bool


class DimensionPoint(ApiModel):
    dimension: str
    value: float


class MetricPeriod(ApiModel):
    start: str | None
    end: str | None
    comparison_start: str | None
    comparison_end: str | None
    bucket_timezone: str
    interval: str


class MetricAggregate(ApiModel):
    metric: MetricName
    unit: str
    total: float
    previous_total: float | None
    delta_percentage: float | None
    points: list[MetricPoint]
    breakdown: list[DimensionPoint]
    period: MetricPeriod


class MetricAggregateEnvelope(ApiModel):
    data: MetricAggregate
