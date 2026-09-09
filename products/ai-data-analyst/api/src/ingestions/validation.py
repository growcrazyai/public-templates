import csv
from dataclasses import dataclass
from io import StringIO

from pydantic import ValidationError

from src.events.models import EventCreate
from src.runs.models import RejectedRow

REQUIRED_HEADERS = {"external_id", "occurred_at", "name", "category", "region", "value"}


@dataclass
class ParsedEvents:
    rows: list[EventCreate]
    rejected: list[RejectedRow]
    duplicates: int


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
