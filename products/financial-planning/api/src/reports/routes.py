from typing import Annotated

from fastapi import APIRouter, Query, Response

from src.db.engine import Repository
from src.envelope import ERROR_RESPONSES
from src.reports.models import StatementEnvelope
from src.reports.service import statement_csv


def create_routes(repository: Repository) -> APIRouter:
    router = APIRouter(prefix="/api/reports", tags=["reports"])

    @router.get("/monthly", response_model=StatementEnvelope, responses=ERROR_RESPONSES)
    def monthly(month: Annotated[str, Query(pattern=r"^\d{4}-\d{2}$")]) -> StatementEnvelope:
        return StatementEnvelope(data=repository.monthly_statement(month))

    @router.get("/monthly.csv", responses=ERROR_RESPONSES)
    def monthly_csv(month: Annotated[str, Query(pattern=r"^\d{4}-\d{2}$")]) -> Response:
        content = statement_csv(repository.monthly_statement(month))
        return Response(
            content,
            media_type="text/csv",
            headers={"content-disposition": f'attachment; filename="statement-{month}.csv"'},
        )

    return router
