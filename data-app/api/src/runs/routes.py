import csv
from io import StringIO

from fastapi import APIRouter, Response

from src.db.engine import Repository
from src.envelope import ERROR_RESPONSES, CollectionEnvelope, DataEnvelope, PageInfo, data
from src.errors import AppError
from src.runs.models import RunDetail, RunPublic


def create_routes(repository: Repository) -> APIRouter:
    router = APIRouter(prefix="/api/runs", tags=["runs"])

    @router.get("", response_model=CollectionEnvelope[RunPublic], responses=ERROR_RESPONSES)
    def read_runs() -> CollectionEnvelope[RunPublic]:
        return CollectionEnvelope(data=repository.list_runs(), page_info=PageInfo())

    @router.get("/{run_id}", response_model=DataEnvelope[RunDetail], responses=ERROR_RESPONSES)
    def read_run(run_id: str) -> DataEnvelope[RunDetail]:
        result = repository.get_run(run_id)
        if not result:
            raise AppError(404, "not_found", "Run was not found")
        return data(result)

    @router.post(
        "/{run_id}/retry", response_model=DataEnvelope[RunDetail], responses=ERROR_RESPONSES
    )
    def retry(run_id: str) -> DataEnvelope[RunDetail]:
        result = repository.retry_run(run_id)
        if not result:
            raise AppError(404, "not_found", "Run was not found")
        return data(result)

    @router.get("/{run_id}/rejected.csv", responses=ERROR_RESPONSES)
    def rejected_csv(run_id: str) -> Response:
        result = repository.get_run(run_id)
        if not result:
            raise AppError(404, "not_found", "Run was not found")
        output = StringIO()
        writer = csv.writer(output)
        writer.writerow(["row_number", "field", "code", "message"])
        for item in result.rejected_rows:
            writer.writerow([item.row_number, item.field, item.code, item.message])
        return Response(
            output.getvalue(),
            media_type="text/csv",
            headers={"content-disposition": f'attachment; filename="{run_id}-rejected.csv"'},
        )

    return router
