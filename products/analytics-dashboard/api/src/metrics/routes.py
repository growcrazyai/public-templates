from datetime import datetime, timedelta
from typing import Annotated

from fastapi import APIRouter, Header, Response

from src.aggregates.routes import CACHE_CONTROL
from src.aggregates.service import strong_etag
from src.db.engine import Repository
from src.envelope import ERROR_RESPONSES
from src.errors import AppError
from src.metrics.models import (
    Channel,
    Comparison,
    MetricAggregateEnvelope,
    MetricFilters,
    MetricName,
    MetricRegion,
)


def create_routes(repository: Repository) -> APIRouter:
    router = APIRouter(prefix="/api/metrics", tags=["business metrics"])

    @router.get("/{metric}", response_model=MetricAggregateEnvelope, responses=ERROR_RESPONSES)
    def aggregate(
        metric: MetricName,
        start: datetime | None = None,
        end: datetime | None = None,
        channel: Channel | None = None,
        region: MetricRegion | None = None,
        compare: Comparison = "previous_period",
        if_none_match: Annotated[str | None, Header(alias="If-None-Match")] = None,
    ) -> Response:
        if start and end and (end < start or end - start > timedelta(days=366)):
            raise AppError(
                400,
                "validation_error",
                "Date range is invalid",
                {"end": ["Use a range of 366 days or less"]},
            )
        payload = {
            "data": repository.metric_aggregate(
                metric,
                MetricFilters(start=start, end=end, channel=channel, region=region),
                compare,
            )
        }
        etag = strong_etag(payload)
        headers = {"cache-control": CACHE_CONTROL, "etag": etag}
        if if_none_match == etag:
            return Response(status_code=304, headers=headers)
        from fastapi.responses import JSONResponse

        return JSONResponse(payload, headers=headers)

    return router
