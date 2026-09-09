from datetime import UTC, datetime

from pydantic import Field, field_serializer, model_validator

from src.envelope import ApiModel
from src.metrics.models import Channel, Comparison, MetricName, MetricRegion


class DashboardCreate(ApiModel):
    name: str = Field(min_length=2, max_length=80)
    description: str = Field(min_length=2, max_length=180)
    start: datetime
    end: datetime
    compare: Comparison = "previous_period"
    channel: Channel | None = None
    region: MetricRegion | None = None
    layout: list[MetricName] = Field(min_length=4, max_length=4)

    @field_serializer("start", "end")
    def serialize_date(self, value: datetime) -> str:
        return value.astimezone(UTC).isoformat().replace("+00:00", "Z")

    @model_validator(mode="after")
    def validate_view(self) -> DashboardCreate:
        if self.end < self.start:
            raise ValueError("end must be after start")
        if set(self.layout) != {"sessions", "signups", "orders", "revenue"}:
            raise ValueError("layout must contain each metric family exactly once")
        return self


class DashboardUpdate(DashboardCreate):
    expected_version: int = Field(ge=1)


class DashboardPublic(DashboardCreate):
    id: str
    version: int


class DashboardEnvelope(ApiModel):
    data: DashboardPublic


class DashboardCollection(ApiModel):
    data: list[DashboardPublic]
    page_info: dict[str, bool | str | None]
