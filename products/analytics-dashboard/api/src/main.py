from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from src.aggregates.routes import create_routes as aggregate_routes
from src.dashboards.routes import create_routes as dashboard_routes
from src.db.engine import Repository, get_repository
from src.errors import install_error_handlers
from src.events.routes import create_routes as event_routes
from src.health.routes import create_routes as health_routes
from src.ingestions.routes import create_routes as ingestion_routes
from src.logging import RequestContextMiddleware, configure_logging
from src.metrics import router as metrics_router
from src.metrics.routes import create_routes as business_metric_routes
from src.runs.routes import create_routes as run_routes


def create_app(repository: Repository | None = None) -> FastAPI:
    configure_logging()
    repo = repository or get_repository()
    application = FastAPI(title="Keyline API", version="1.0.0")
    application.add_middleware(RequestContextMiddleware)
    application.add_middleware(
        CORSMiddleware,
        allow_origins=[],
        allow_methods=["GET", "POST", "PUT", "DELETE"],
        allow_headers=["Content-Type", "Idempotency-Key", "If-None-Match", "X-Request-Id"],
    )
    install_error_handlers(application)
    application.include_router(health_routes(repo))
    application.include_router(metrics_router)
    application.include_router(ingestion_routes(repo))
    application.include_router(run_routes(repo))
    application.include_router(event_routes(repo))
    application.include_router(aggregate_routes(repo))
    application.include_router(business_metric_routes(repo))
    application.include_router(dashboard_routes(repo))
    return application


app = create_app()
