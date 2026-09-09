from datetime import datetime
from typing import Literal

from src.envelope import ApiModel

RunStatus = Literal[
    "queued",
    "processing",
    "succeeded",
    "partially-succeeded",
    "failed",
    "retrying",
]


class RunStage(ApiModel):
    name: str
    status: Literal["pending", "active", "complete", "failed"]
    at: datetime | None = None


class RejectedRow(ApiModel):
    row_number: int
    field: str
    code: str
    message: str
    raw: dict[str, str]


class RunPublic(ApiModel):
    id: str
    file_name: str
    status: RunStatus
    total_count: int
    accepted_count: int
    rejected_count: int
    duplicate_count: int
    started_at: datetime
    completed_at: datetime | None = None
    stages: list[RunStage]


class RunDetail(RunPublic):
    rejected_rows: list[RejectedRow]
