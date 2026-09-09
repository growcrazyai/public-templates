from datetime import UTC, datetime
from typing import Literal

from pydantic import Field, field_serializer

from src.envelope import ApiModel

Category = Literal["handoff", "inspection", "repair", "review"]
Region = Literal["north", "south", "west"]
EventSort = Literal["newest", "oldest", "value_desc", "value_asc"]


class EventCreate(ApiModel):
    external_id: str = Field(min_length=2, max_length=80)
    occurred_at: datetime
    name: str = Field(min_length=2, max_length=120)
    category: Category
    region: Region
    value: float = Field(ge=0, le=1_000_000)

    @field_serializer("occurred_at")
    def serialize_date(self, value: datetime) -> str:
        return value.astimezone(UTC).isoformat().replace("+00:00", "Z")


class EventPublic(EventCreate):
    id: str


class EventFilters(ApiModel):
    start: datetime | None = None
    end: datetime | None = None
    category: Category | None = None
    region: Region | None = None
    query: str | None = None


class EventQuery(EventFilters):
    sort: EventSort = "newest"
    limit: int = Field(default=50, ge=1, le=100)
    cursor: str | None = None
