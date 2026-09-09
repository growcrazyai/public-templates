from collections.abc import Mapping
from datetime import datetime, timedelta
from typing import Annotated, Literal

from fastapi import APIRouter, Header, Response

from src.aggregates.service import (
    BreakdownEnvelope,
    SummaryEnvelope,
    TimeseriesEnvelope,
    strong_etag,
)
from src.db.engine import Repository
from src.envelope import ERROR_RESPONSES
from src.errors import AppError
from src.events.models import Category, EventFilters, Region

CACHE_CONTROL = "public, max-age=30, stale-while-revalidate=300"


def create_routes(repository: Repository) -> APIRouter:
    router = APIRouter(prefix="/api/aggregates", tags=["aggregates"])

    def filters(
        start: datetime | None = None,
        end: datetime | None = None,
        category: Category | None = None,
        region: Region | None = None,
        q: str | None = None,
    ) -> EventFilters:
        if start and end and (end < start or end - start > timedelta(days=366)):
            raise AppError(
                400,
                "validation_error",
                "Date range is invalid",
                {"end": ["Use a range of 366 days or less"]},
            )
        return EventFilters(start=start, end=end, category=category, region=region, query=q)

    def cached(payload: Mapping[str, object], if_none_match: str | None) -> Response:
        etag = strong_etag(payload)
        headers = {"cache-control": CACHE_CONTROL, "etag": etag}
        if if_none_match == etag:
            return Response(status_code=304, headers=headers)
        from fastapi.responses import JSONResponse

        return JSONResponse(dict(payload), headers=headers)

    @router.get("/summary", response_model=SummaryEnvelope, responses=ERROR_RESPONSES)
    def summary(
        start: datetime | None = None,
        end: datetime | None = None,
        category: Category | None = None,
        region: Region | None = None,
        q: str | None = None,
        if_none_match: Annotated[str | None, Header(alias="If-None-Match")] = None,
    ) -> Response:
        payload = {"data": repository.summary(filters(start, end, category, region, q))}
        return cached(payload, if_none_match)

    @router.get("/timeseries", response_model=TimeseriesEnvelope, responses=ERROR_RESPONSES)
    def timeseries(
        interval: Literal["day", "week", "month"] = "day",
        start: datetime | None = None,
        end: datetime | None = None,
        category: Category | None = None,
        region: Region | None = None,
        q: str | None = None,
        if_none_match: Annotated[str | None, Header(alias="If-None-Match")] = None,
    ) -> Response:
        payload = {
            "data": repository.timeseries(filters(start, end, category, region, q), interval),
            "meta": {"bucketTimezone": "UTC", "interval": interval, "unit": "events"},
        }
        return cached(payload, if_none_match)

    @router.get("/breakdown", response_model=BreakdownEnvelope, responses=ERROR_RESPONSES)
    def breakdown(
        start: datetime | None = None,
        end: datetime | None = None,
        category: Category | None = None,
        region: Region | None = None,
        q: str | None = None,
        if_none_match: Annotated[str | None, Header(alias="If-None-Match")] = None,
    ) -> Response:
        payload = {
            "data": repository.breakdown(filters(start, end, category, region, q)),
            "meta": {"unit": "events"},
        }
        return cached(payload, if_none_match)

    return router
