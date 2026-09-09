from typing import Annotated

from fastapi import APIRouter, Query, Response, status

from src.dashboards.models import (
    DashboardCollection,
    DashboardCreate,
    DashboardEnvelope,
    DashboardUpdate,
)
from src.db.engine import Repository
from src.envelope import ERROR_RESPONSES
from src.errors import AppError


def create_routes(repository: Repository) -> APIRouter:
    router = APIRouter(prefix="/api/dashboards", tags=["dashboards"])

    @router.get("", response_model=DashboardCollection, responses=ERROR_RESPONSES)
    def list_dashboards() -> DashboardCollection:
        return DashboardCollection(
            data=repository.list_dashboards(),
            page_info={"nextCursor": None, "hasMore": False},
        )

    @router.post(
        "",
        response_model=DashboardEnvelope,
        responses=ERROR_RESPONSES,
        status_code=status.HTTP_201_CREATED,
    )
    def create_dashboard(create: DashboardCreate) -> DashboardEnvelope:
        if create.end < create.start:
            raise AppError(
                400, "validation_error", "End must be after start", {"end": ["Invalid range"]}
            )
        return DashboardEnvelope(data=repository.create_dashboard(create))

    @router.get("/{dashboard_id}", response_model=DashboardEnvelope, responses=ERROR_RESPONSES)
    def get_dashboard(dashboard_id: str) -> DashboardEnvelope:
        dashboard = repository.get_dashboard(dashboard_id)
        if dashboard is None:
            raise AppError(404, "not_found", "Dashboard not found")
        return DashboardEnvelope(data=dashboard)

    @router.put("/{dashboard_id}", response_model=DashboardEnvelope, responses=ERROR_RESPONSES)
    def update_dashboard(dashboard_id: str, update: DashboardUpdate) -> DashboardEnvelope:
        dashboard = repository.update_dashboard(dashboard_id, update)
        if dashboard is None:
            raise AppError(404, "not_found", "Dashboard not found")
        return DashboardEnvelope(data=dashboard)

    @router.delete(
        "/{dashboard_id}",
        status_code=status.HTTP_204_NO_CONTENT,
        responses=ERROR_RESPONSES,
    )
    def delete_dashboard(
        dashboard_id: str,
        expected_version: Annotated[int, Query(alias="expectedVersion", ge=1)],
    ) -> Response:
        if not repository.delete_dashboard(dashboard_id, expected_version):
            raise AppError(404, "not_found", "Dashboard not found")
        return Response(status_code=204)

    return router
