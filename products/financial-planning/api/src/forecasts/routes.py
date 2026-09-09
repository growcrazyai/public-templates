from fastapi import APIRouter

from src.db.engine import Repository
from src.envelope import ERROR_RESPONSES
from src.forecasts.models import ForecastEnvelope


def create_routes(repository: Repository) -> APIRouter:
    router = APIRouter(prefix="/api/forecasts", tags=["forecasts"])

    @router.get("", response_model=ForecastEnvelope, responses=ERROR_RESPONSES)
    def forecast() -> ForecastEnvelope:
        return ForecastEnvelope(data=repository.forecast())

    return router
