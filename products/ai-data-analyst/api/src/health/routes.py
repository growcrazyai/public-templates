from fastapi import APIRouter

from src.db.engine import Repository
from src.errors import AppError


def create_routes(repository: Repository) -> APIRouter:
    router = APIRouter(tags=["operations"])

    @router.get("/health/live", include_in_schema=False)
    def live() -> dict[str, str]:
        return {"status": "live"}

    @router.get("/health/ready", include_in_schema=False)
    def ready() -> dict[str, str]:
        if not repository.ping():
            raise AppError(503, "not_ready", "Database is unavailable")
        return {"status": "ready", "database": "reachable"}

    return router
