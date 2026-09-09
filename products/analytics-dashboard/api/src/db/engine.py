import base64
import json
from collections.abc import Sequence
from datetime import UTC, datetime
from functools import lru_cache
from typing import Protocol
from uuid import uuid4

from sqlalchemy import Engine, create_engine, text

from src.aggregates.service import (
    memory_breakdown,
    memory_summary,
    memory_timeseries,
    sql_breakdown,
    sql_summary,
    sql_timeseries,
)
from src.config import get_settings
from src.dashboards.models import DashboardCreate, DashboardPublic, DashboardUpdate
from src.errors import AppError
from src.events.models import EventCreate, EventFilters, EventPublic, EventQuery
from src.metrics.models import (
    Comparison,
    MetricEventCreate,
    MetricEventPublic,
    MetricFilters,
    MetricName,
)
from src.metrics.service import memory_metric_aggregate, sql_metric_aggregate
from src.runs.models import RejectedRow, RunDetail, RunPublic, RunStage


class Repository(Protocol):
    def ping(self) -> bool: ...
    def ingest(
        self,
        file_name: str,
        rows: list[EventCreate],
        rejected: list[RejectedRow],
        duplicates: int,
        idempotency_key: str,
    ) -> RunDetail: ...
    def list_runs(self) -> list[RunPublic]: ...
    def get_run(self, run_id: str) -> RunDetail | None: ...
    def retry_run(self, run_id: str) -> RunDetail | None: ...
    def list_events(self, query: EventQuery) -> tuple[list[EventPublic], str | None]: ...
    def get_event(self, event_id: str) -> EventPublic | None: ...
    def summary(self, filters: EventFilters) -> dict[str, object]: ...
    def timeseries(self, filters: EventFilters, interval: str) -> list[dict[str, object]]: ...
    def breakdown(self, filters: EventFilters) -> list[dict[str, object]]: ...
    def ingest_metrics(
        self,
        file_name: str,
        rows: list[MetricEventCreate],
        rejected: list[RejectedRow],
        duplicates: int,
        idempotency_key: str,
    ) -> RunDetail: ...
    def metric_aggregate(
        self, metric: MetricName, filters: MetricFilters, compare: Comparison
    ) -> dict[str, object]: ...
    def list_dashboards(self) -> list[DashboardPublic]: ...
    def get_dashboard(self, dashboard_id: str) -> DashboardPublic | None: ...
    def create_dashboard(self, create: DashboardCreate) -> DashboardPublic: ...
    def update_dashboard(
        self, dashboard_id: str, update: DashboardUpdate
    ) -> DashboardPublic | None: ...
    def delete_dashboard(self, dashboard_id: str, expected_version: int) -> bool: ...


class MemoryRepository:
    def __init__(self) -> None:
        self.events: list[EventPublic] = []
        self.metric_events: list[MetricEventPublic] = []
        self.dashboards: dict[str, DashboardPublic] = {}
        self.runs: dict[str, RunDetail] = {}
        self.idempotency_keys: set[str] = set()
        self.next_event_id = 1

    def ping(self) -> bool:
        return True

    def add_events(self, rows: Sequence[EventCreate]) -> None:
        for row in rows:
            self.events.append(
                EventPublic(id=f"event-{self.next_event_id:06d}", **row.model_dump())
            )
            self.next_event_id += 1

    def ingest(
        self,
        file_name: str,
        rows: list[EventCreate],
        rejected: list[RejectedRow],
        duplicates: int,
        idempotency_key: str,
    ) -> RunDetail:
        if idempotency_key in self.idempotency_keys:
            raise AppError(409, "idempotency_conflict", "This idempotency key was already used")
        self.idempotency_keys.add(idempotency_key)
        existing = {item.external_id for item in self.events}
        accepted = [row for row in rows if row.external_id not in existing]
        database_duplicates = len(rows) - len(accepted)
        self.add_events(accepted)
        now = datetime.now(UTC)
        status = (
            "partially-succeeded" if rejected or duplicates or database_duplicates else "succeeded"
        )
        run_id = f"run-{uuid4()}"
        run = RunDetail(
            id=run_id,
            file_name=file_name,
            status=status,
            total_count=len(rows) + len(rejected) + duplicates,
            accepted_count=len(accepted),
            rejected_count=len(rejected),
            duplicate_count=duplicates + database_duplicates,
            started_at=now,
            completed_at=now,
            stages=_complete_stages(now),
            rejected_rows=rejected,
        )
        self.runs[run_id] = run
        return run

    def list_runs(self) -> list[RunPublic]:
        return sorted(self.runs.values(), key=lambda item: item.started_at, reverse=True)

    def get_run(self, run_id: str) -> RunDetail | None:
        return self.runs.get(run_id)

    def retry_run(self, run_id: str) -> RunDetail | None:
        run = self.runs.get(run_id)
        if not run:
            return None
        retried = run.model_copy(
            update={"status": "succeeded", "completed_at": datetime.now(UTC), "rejected_rows": []}
        )
        self.runs[run_id] = retried
        return retried

    def list_events(self, query: EventQuery) -> tuple[list[EventPublic], str | None]:
        filtered = _filter_events(self.events, query)
        reverse = query.sort in {"newest", "value_desc"}
        ordered = sorted(filtered, key=lambda item: item.id)
        if query.sort.startswith("value"):
            ordered.sort(key=lambda item: item.value, reverse=reverse)
        else:
            ordered.sort(key=lambda item: item.occurred_at, reverse=reverse)
        if query.cursor:
            cursor_id = _decode_cursor(query.cursor)
            index = next(
                (position for position, item in enumerate(ordered) if item.id == cursor_id), -1
            )
            ordered = ordered[index + 1 :] if index >= 0 else ordered
        page = ordered[: query.limit]
        next_cursor = _encode_cursor(page[-1].id) if len(ordered) > query.limit and page else None
        return page, next_cursor

    def get_event(self, event_id: str) -> EventPublic | None:
        return next((item for item in self.events if item.id == event_id), None)

    def summary(self, filters: EventFilters) -> dict[str, object]:
        return memory_summary(_filter_events(self.events, filters))

    def timeseries(self, filters: EventFilters, interval: str) -> list[dict[str, object]]:
        return memory_timeseries(_filter_events(self.events, filters), interval)

    def breakdown(self, filters: EventFilters) -> list[dict[str, object]]:
        return memory_breakdown(_filter_events(self.events, filters))

    def ingest_metrics(
        self,
        file_name: str,
        rows: list[MetricEventCreate],
        rejected: list[RejectedRow],
        duplicates: int,
        idempotency_key: str,
    ) -> RunDetail:
        if idempotency_key in self.idempotency_keys:
            raise AppError(409, "idempotency_conflict", "This idempotency key was already used")
        self.idempotency_keys.add(idempotency_key)
        existing = {item.external_id for item in self.metric_events}
        accepted = [row for row in rows if row.external_id not in existing]
        database_duplicates = len(rows) - len(accepted)
        for row in accepted:
            self.metric_events.append(
                MetricEventPublic(
                    id=f"metric-event-{len(self.metric_events) + 1:06d}", **row.model_dump()
                )
            )
        now = datetime.now(UTC)
        duplicate_count = duplicates + database_duplicates
        run = RunDetail(
            id=f"run-{uuid4()}",
            file_name=file_name,
            status="partially-succeeded" if rejected or duplicate_count else "succeeded",
            total_count=len(rows) + len(rejected) + duplicates,
            accepted_count=len(accepted),
            rejected_count=len(rejected),
            duplicate_count=duplicate_count,
            started_at=now,
            completed_at=now,
            stages=_complete_stages(now),
            rejected_rows=rejected,
        )
        self.runs[run.id] = run
        return run

    def metric_aggregate(
        self, metric: MetricName, filters: MetricFilters, compare: Comparison
    ) -> dict[str, object]:
        return memory_metric_aggregate(self.metric_events, metric, filters, compare)

    def list_dashboards(self) -> list[DashboardPublic]:
        return sorted(self.dashboards.values(), key=lambda item: (item.name, item.id))

    def get_dashboard(self, dashboard_id: str) -> DashboardPublic | None:
        return self.dashboards.get(dashboard_id)

    def create_dashboard(self, create: DashboardCreate) -> DashboardPublic:
        dashboard = DashboardPublic(id=f"dashboard-{uuid4()}", version=1, **create.model_dump())
        self.dashboards[dashboard.id] = dashboard
        return dashboard

    def update_dashboard(
        self, dashboard_id: str, update: DashboardUpdate
    ) -> DashboardPublic | None:
        dashboard = self.dashboards.get(dashboard_id)
        if dashboard is None:
            return None
        if dashboard.version != update.expected_version:
            raise AppError(409, "concurrent_edit", "This dashboard changed in another session")
        updated = DashboardPublic(
            id=dashboard_id,
            version=dashboard.version + 1,
            **update.model_dump(exclude={"expected_version"}),
        )
        self.dashboards[dashboard_id] = updated
        return updated

    def delete_dashboard(self, dashboard_id: str, expected_version: int) -> bool:
        dashboard = self.dashboards.get(dashboard_id)
        if dashboard is None:
            return False
        if dashboard.version != expected_version:
            raise AppError(409, "concurrent_edit", "This dashboard changed in another session")
        del self.dashboards[dashboard_id]
        return True


class PostgresRepository:
    def __init__(self, engine: Engine) -> None:
        self.engine = engine

    def ping(self) -> bool:
        with self.engine.connect() as connection:
            result: bool = connection.execute(text("SELECT 1")).scalar_one() == 1
            return result

    def ingest(
        self,
        file_name: str,
        rows: list[EventCreate],
        rejected: list[RejectedRow],
        duplicates: int,
        idempotency_key: str,
    ) -> RunDetail:
        from src.ingestions.service import ingest_events

        return ingest_events(self.engine, file_name, rows, rejected, duplicates, idempotency_key)

    def list_runs(self) -> list[RunPublic]:
        from src.runs.service import list_runs

        return list_runs(self.engine)

    def get_run(self, run_id: str) -> RunDetail | None:
        from src.runs.service import get_run

        return get_run(self.engine, run_id)

    def retry_run(self, run_id: str) -> RunDetail | None:
        from src.runs.service import retry_run

        return retry_run(self.engine, run_id)

    def list_events(self, query: EventQuery) -> tuple[list[EventPublic], str | None]:
        from src.events.service import list_events

        return list_events(self.engine, query)

    def get_event(self, event_id: str) -> EventPublic | None:
        from src.events.service import get_event

        return get_event(self.engine, event_id)

    def summary(self, filters: EventFilters) -> dict[str, object]:
        return sql_summary(self.engine, filters)

    def timeseries(self, filters: EventFilters, interval: str) -> list[dict[str, object]]:
        return sql_timeseries(self.engine, filters, interval)

    def breakdown(self, filters: EventFilters) -> list[dict[str, object]]:
        return sql_breakdown(self.engine, filters)

    def ingest_metrics(
        self,
        file_name: str,
        rows: list[MetricEventCreate],
        rejected: list[RejectedRow],
        duplicates: int,
        idempotency_key: str,
    ) -> RunDetail:
        from src.ingestions.service import ingest_metric_events

        return ingest_metric_events(
            self.engine, file_name, rows, rejected, duplicates, idempotency_key
        )

    def metric_aggregate(
        self, metric: MetricName, filters: MetricFilters, compare: Comparison
    ) -> dict[str, object]:
        return sql_metric_aggregate(self.engine, metric, filters, compare)

    def list_dashboards(self) -> list[DashboardPublic]:
        from src.dashboards.service import sql_list_dashboards

        return sql_list_dashboards(self.engine)

    def get_dashboard(self, dashboard_id: str) -> DashboardPublic | None:
        from src.dashboards.service import sql_get_dashboard

        return sql_get_dashboard(self.engine, dashboard_id)

    def create_dashboard(self, create: DashboardCreate) -> DashboardPublic:
        from src.dashboards.service import sql_create_dashboard

        return sql_create_dashboard(self.engine, create)

    def update_dashboard(
        self, dashboard_id: str, update: DashboardUpdate
    ) -> DashboardPublic | None:
        from src.dashboards.service import sql_update_dashboard

        return sql_update_dashboard(self.engine, dashboard_id, update)

    def delete_dashboard(self, dashboard_id: str, expected_version: int) -> bool:
        from src.dashboards.service import sql_delete_dashboard

        return sql_delete_dashboard(self.engine, dashboard_id, expected_version)


@lru_cache
def get_engine() -> Engine:
    return create_engine(get_settings().database_url, pool_pre_ping=True)


@lru_cache
def get_repository() -> PostgresRepository:
    return PostgresRepository(get_engine())


def _filter_events(events: Sequence[EventPublic], filters: EventFilters) -> list[EventPublic]:
    return [
        item
        for item in events
        if (not filters.start or item.occurred_at >= filters.start)
        and (not filters.end or item.occurred_at <= filters.end)
        and (not filters.category or item.category == filters.category)
        and (not filters.region or item.region == filters.region)
        and (not filters.query or filters.query.casefold() in item.name.casefold())
    ]


def _complete_stages(at: datetime) -> list[RunStage]:
    return [
        RunStage(name="Upload", status="complete", at=at),
        RunStage(name="Validate", status="complete", at=at),
        RunStage(name="Persist", status="complete", at=at),
        RunStage(name="Aggregate", status="complete", at=at),
    ]


def _encode_cursor(value: str) -> str:
    return base64.urlsafe_b64encode(json.dumps({"id": value}).encode()).decode().rstrip("=")


def _decode_cursor(value: str) -> str:
    try:
        padded = value + "=" * (-len(value) % 4)
        return str(json.loads(base64.urlsafe_b64decode(padded))["id"])
    except (ValueError, KeyError, json.JSONDecodeError) as error:
        raise AppError(
            400, "validation_error", "Cursor is invalid", {"cursor": ["Invalid cursor"]}
        ) from error
