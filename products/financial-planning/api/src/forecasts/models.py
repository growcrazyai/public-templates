from typing import Literal

from src.envelope import ApiModel


class ForecastPoint(ApiModel):
    month: str
    actual: float | None
    projection: float | None
    status: Literal["actual", "projected"]


class ForecastResult(ApiModel):
    method: str
    unit: str
    points: list[ForecastPoint]


class ForecastEnvelope(ApiModel):
    data: ForecastResult
