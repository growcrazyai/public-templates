import csv
from dataclasses import dataclass
from io import StringIO

from pydantic import ValidationError

from src.events.models import EventCreate
from src.metrics.models import MetricEventCreate
from src.runs.models import RejectedRow

REQUIRED_HEADERS = {"external_id", "occurred_at", "name", "category", "region", "value"}
METRIC_HEADERS = {"external_id", "occurred_at", "metric", "value", "channel", "region"}


@dataclass
class ParsedEvents:
    rows: list[EventCreate]
    rejected: list[RejectedRow]
    duplicates: int


@dataclass
class ParsedMetrics:
    rows: list[MetricEventCreate]
    rejected: list[RejectedRow]
    duplicates: int


def is_metric_csv(content: bytes) -> bool:
    reader = csv.DictReader(StringIO(content.decode("utf-8-sig")))
    return bool(reader.fieldnames and METRIC_HEADERS.issubset(reader.fieldnames))


def _issue_code(error_type: str) -> str:
    if "datetime" in error_type:
        return "invalid_datetime"
    if "float" in error_type or "number" in error_type:
        return "invalid_number"
    if "missing" in error_type or "too_short" in error_type:
        return "missing_value"
    return "invalid_value"


def parse_events_csv(content: bytes) -> ParsedEvents:
    text = content.decode("utf-8-sig")
    reader = csv.DictReader(StringIO(text))
    if not reader.fieldnames or not REQUIRED_HEADERS.issubset(reader.fieldnames):
        missing = sorted(REQUIRED_HEADERS - set(reader.fieldnames or []))
        return ParsedEvents(
            rows=[],
            rejected=[
                RejectedRow(
                    row_number=1,
                    field="file",
                    code="missing_value",
                    message=f"Missing columns: {', '.join(missing)}",
                    raw={},
                )
            ],
            duplicates=0,
        )

    rows: list[EventCreate] = []
    rejected: list[RejectedRow] = []
    seen: set[str] = set()
    duplicates = 0
    for row_number, raw in enumerate(reader, start=2):
        external_id = raw.get("external_id", "")
        if external_id and external_id in seen:
            duplicates += 1
            continue
        try:
            event = EventCreate.model_validate(raw)
        except ValidationError as error:
            issue = error.errors()[0]
            rejected.append(
                RejectedRow(
                    row_number=row_number,
                    field=str(issue["loc"][-1]),
                    code=_issue_code(str(issue["type"])),
                    message=str(issue["msg"]),
                    raw={key: value or "" for key, value in raw.items()},
                )
            )
            continue
        seen.add(event.external_id)
        rows.append(event)
    return ParsedEvents(rows=rows, rejected=rejected, duplicates=duplicates)


def parse_metrics_csv(content: bytes) -> ParsedMetrics:
    text = content.decode("utf-8-sig")
    reader = csv.DictReader(StringIO(text))
    if not reader.fieldnames or not METRIC_HEADERS.issubset(reader.fieldnames):
        missing = sorted(METRIC_HEADERS - set(reader.fieldnames or []))
        return ParsedMetrics(
            rows=[],
            rejected=[
                RejectedRow(
                    row_number=1,
                    field="file",
                    code="missing_value",
                    message=f"Missing columns: {', '.join(missing)}",
                    raw={},
                )
            ],
            duplicates=0,
        )
    rows: list[MetricEventCreate] = []
    rejected: list[RejectedRow] = []
    seen: set[str] = set()
    duplicates = 0
    for row_number, raw in enumerate(reader, start=2):
        external_id = raw.get("external_id", "")
        if external_id and external_id in seen:
            duplicates += 1
            continue
        try:
            event = MetricEventCreate.model_validate(raw)
        except ValidationError as error:
            issue = error.errors()[0]
            rejected.append(
                RejectedRow(
                    row_number=row_number,
                    field=str(issue["loc"][-1]),
                    code=_issue_code(str(issue["type"])),
                    message=str(issue["msg"]),
                    raw={key: value or "" for key, value in raw.items()},
                )
            )
            continue
        seen.add(event.external_id)
        rows.append(event)
    return ParsedMetrics(rows=rows, rejected=rejected, duplicates=duplicates)
