from datetime import UTC, date, datetime
from typing import Literal

from pydantic import Field, field_serializer

from src.envelope import ApiModel

Category = Literal["handoff", "inspection", "repair", "review"]
Region = Literal["north", "south", "west"]
EventSort = Literal["newest", "oldest", "value_desc", "value_asc"]
TransactionCategory = Literal[
    "salary",
    "consulting",
    "housing",
    "groceries",
    "transport",
    "utilities",
    "insurance",
    "software",
    "travel",
]
Account = Literal["operating", "reserve"]
TransactionSort = Literal["newest", "oldest", "amount_desc", "amount_asc"]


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


class TransactionCreate(ApiModel):
    external_id: str = Field(min_length=2, max_length=80)
    date: date
    category: TransactionCategory
    amount: float = Field(ge=-1_000_000, le=1_000_000)
    account: Account


class TransactionPublic(TransactionCreate):
    id: str


class TransactionQuery(ApiModel):
    month: str | None = Field(default=None, pattern=r"^\d{4}-\d{2}$")
    start: date | None = None
    end: date | None = None
    category: TransactionCategory | None = None
    account: Account | None = None
    sort: TransactionSort = "newest"
    limit: int = Field(default=50, ge=1, le=100)
    cursor: str | None = None
