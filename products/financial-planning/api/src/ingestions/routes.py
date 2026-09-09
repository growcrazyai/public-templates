from typing import Annotated

import structlog
from fastapi import APIRouter, File, Header, UploadFile, status

from src.db.engine import Repository
from src.envelope import ERROR_RESPONSES, DataEnvelope, data
from src.errors import AppError
from src.ingestions.models import IngestionResult
from src.ingestions.validation import is_transaction_csv, parse_events_csv, parse_transactions_csv
from src.logging import request_id
from src.metrics import TimedIngestion

MAX_UPLOAD_BYTES = 5 * 1024 * 1024


def create_routes(repository: Repository) -> APIRouter:
    router = APIRouter(prefix="/api/ingestions", tags=["ingestions"])

    @router.post(
        "",
        status_code=status.HTTP_201_CREATED,
        response_model=DataEnvelope[IngestionResult],
        responses=ERROR_RESPONSES,
    )
    async def create_ingestion(
        file: Annotated[UploadFile, File()],
        idempotency_key: Annotated[
            str, Header(alias="Idempotency-Key", min_length=4, max_length=120)
        ],
    ) -> DataEnvelope[IngestionResult]:
        if file.content_type not in {"text/csv", "application/csv", "application/vnd.ms-excel"}:
            raise AppError(
                400,
                "validation_error",
                "Upload a CSV file",
                {"file": ["CSV content type required"]},
            )
        content = await file.read(MAX_UPLOAD_BYTES + 1)
        if len(content) > MAX_UPLOAD_BYTES:
            raise AppError(
                400, "validation_error", "Upload is too large", {"file": ["Maximum size is 5 MiB"]}
            )
        with TimedIngestion():
            if is_transaction_csv(content):
                transactions = parse_transactions_csv(content)
                result = repository.ingest_transactions(
                    file.filename or "transactions.csv",
                    transactions.rows,
                    transactions.rejected,
                    transactions.duplicates,
                    idempotency_key,
                )
            else:
                parsed = parse_events_csv(content)
                result = repository.ingest(
                    file.filename or "events.csv",
                    parsed.rows,
                    parsed.rejected,
                    parsed.duplicates,
                    idempotency_key,
                )
        structlog.get_logger().info(
            "ingestion.completed", requestId=request_id.get(), runId=result.id, status=result.status
        )
        return data(IngestionResult.model_validate(result.model_dump()))

    return router
