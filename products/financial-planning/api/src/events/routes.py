from datetime import date, datetime, timedelta
from typing import Annotated

from fastapi import APIRouter, Query

from src.db.engine import Repository
from src.envelope import ERROR_RESPONSES, CollectionEnvelope, DataEnvelope, PageInfo, data
from src.errors import AppError
from src.events.models import (
    Account,
    Category,
    EventPublic,
    EventQuery,
    EventSort,
    Region,
    TransactionCategory,
    TransactionPublic,
    TransactionQuery,
    TransactionSort,
)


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


def create_transaction_routes(repository: Repository) -> APIRouter:
    router = APIRouter(prefix="/api/transactions", tags=["transactions"])

    @router.get("", response_model=CollectionEnvelope[TransactionPublic], responses=ERROR_RESPONSES)
    def read_transactions(
        month: Annotated[str | None, Query(pattern=r"^\d{4}-\d{2}$")] = None,
        start: date | None = None,
        end: date | None = None,
        category: TransactionCategory | None = None,
        account: Account | None = None,
        sort: TransactionSort = "newest",
        limit: Annotated[int, Query(ge=1, le=100)] = 50,
        cursor: str | None = None,
    ) -> CollectionEnvelope[TransactionPublic]:
        if start and end and (end < start or end - start > timedelta(days=366)):
            raise AppError(
                400,
                "validation_error",
                "Date range is invalid",
                {"end": ["Use a range of 366 days or less"]},
            )
        page, next_cursor = repository.list_transactions(
            TransactionQuery(
                month=month,
                start=start,
                end=end,
                category=category,
                account=account,
                sort=sort,
                limit=limit,
                cursor=cursor,
            )
        )
        return CollectionEnvelope(
            data=page,
            page_info=PageInfo(next_cursor=next_cursor, has_more=next_cursor is not None),
        )

    @router.get(
        "/{transaction_id}",
        response_model=DataEnvelope[TransactionPublic],
        responses=ERROR_RESPONSES,
    )
    def read_transaction(transaction_id: str) -> DataEnvelope[TransactionPublic]:
        result = repository.get_transaction(transaction_id)
        if result is None:
            raise AppError(404, "not_found", "Transaction was not found")
        return data(result)

    return router
