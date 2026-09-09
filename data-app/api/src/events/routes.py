from datetime import datetime, timedelta
from typing import Annotated

from fastapi import APIRouter, Query

from src.db.engine import Repository
from src.envelope import ERROR_RESPONSES, CollectionEnvelope, DataEnvelope, PageInfo, data
from src.errors import AppError
from src.events.models import Category, EventPublic, EventQuery, EventSort, Region


def create_routes(repository: Repository) -> APIRouter:
    router = APIRouter(prefix="/api/events", tags=["events"])

    @router.get("", response_model=CollectionEnvelope[EventPublic], responses=ERROR_RESPONSES)
    def read_events(
        start: datetime | None = None,
        end: datetime | None = None,
        category: Category | None = None,
        region: Region | None = None,
        query: Annotated[str | None, Query(alias="q", max_length=120)] = None,
        sort: EventSort = "newest",
        limit: Annotated[int, Query(ge=1, le=100)] = 50,
        cursor: str | None = None,
    ) -> CollectionEnvelope[EventPublic]:
        if start and end and (end < start or end - start > timedelta(days=366)):
            raise AppError(
                400,
                "validation_error",
                "Date range is invalid",
                {"end": ["Use a range of 366 days or less"]},
            )
        page, next_cursor = repository.list_events(
            EventQuery(
                start=start,
                end=end,
                category=category,
                region=region,
                query=query,
                sort=sort,
                limit=limit,
                cursor=cursor,
            )
        )
        return CollectionEnvelope(
            data=page,
            page_info=PageInfo(next_cursor=next_cursor, has_more=next_cursor is not None),
        )

    @router.get("/{event_id}", response_model=DataEnvelope[EventPublic], responses=ERROR_RESPONSES)
    def read_event(event_id: str) -> DataEnvelope[EventPublic]:
        result = repository.get_event(event_id)
        if not result:
            raise AppError(404, "not_found", "Event was not found")
        return data(result)

    return router
