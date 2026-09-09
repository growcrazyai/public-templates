"""Business metric families, comparison aggregates, and operational counters."""

from dataclasses import dataclass
from time import monotonic

from fastapi import APIRouter, Response


@dataclass
class Metrics:
    ingestion_count: int = 0
    ingestion_errors: int = 0
    ingestion_duration_seconds: float = 0


metrics = Metrics()
router = APIRouter()


class TimedIngestion:
    def __enter__(self) -> TimedIngestion:
        self.started = monotonic()
        return self

    def __exit__(self, exc_type: object, _exc: object, _traceback: object) -> None:
        metrics.ingestion_count += 1
        metrics.ingestion_duration_seconds += monotonic() - self.started
        if exc_type is not None:
            metrics.ingestion_errors += 1


@router.get("/metrics", include_in_schema=False)
def read_metrics() -> Response:
    body = "\n".join(
        [
            "# TYPE data_app_ingestion_duration_seconds counter",
            f"data_app_ingestion_duration_seconds {metrics.ingestion_duration_seconds:.6f}",
            "# TYPE data_app_ingestion_errors_total counter",
            f"data_app_ingestion_errors_total {metrics.ingestion_errors}",
            "# TYPE data_app_ingestions_total counter",
            f"data_app_ingestions_total {metrics.ingestion_count}",
            "",
        ]
    )
    return Response(body, media_type="text/plain; version=0.0.4")
