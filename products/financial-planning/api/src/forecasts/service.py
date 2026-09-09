from calendar import monthrange
from datetime import date

from sqlalchemy import Engine, text

from src.events.models import TransactionPublic
from src.forecasts.models import ForecastPoint, ForecastResult


def trailing_average_projection(values: list[float], periods: int) -> list[float]:
    if not values or periods < 1:
        return []
    window = values[-3:]
    average = round(sum(window) / len(window), 2)
    return [average for _ in range(periods)]


def memory_monthly_net(transactions: list[TransactionPublic]) -> list[tuple[str, float]]:
    totals: dict[str, float] = {}
    for transaction in transactions:
        month = transaction.date.strftime("%Y-%m")
        totals[month] = totals.get(month, 0) + transaction.amount
    return [(month, round(value, 2)) for month, value in sorted(totals.items())]


def sql_monthly_net(engine: Engine) -> list[tuple[str, float]]:
    with engine.connect() as connection:
        rows = (
            connection.execute(
                text(
                    """SELECT to_char(posted_on, 'YYYY-MM') AS month, SUM(amount) AS total
                FROM transactions GROUP BY month ORDER BY month"""
                )
            )
            .mappings()
            .all()
        )
    return [(str(row["month"]), round(float(row["total"]), 2)) for row in rows]


def build_forecast(monthly: list[tuple[str, float]]) -> ForecastResult:
    observed = monthly[-9:]
    projection_values = trailing_average_projection([value for _, value in monthly], periods=3)
    points = [
        ForecastPoint(month=month, actual=value, projection=None, status="actual")
        for month, value in observed
    ]
    last_month = monthly[-1][0] if monthly else "2026-08"
    for offset, value in enumerate(projection_values, start=1):
        points.append(
            ForecastPoint(
                month=_add_months(last_month, offset),
                actual=None,
                projection=value,
                status="projected",
            )
        )
    return ForecastResult(method="Trailing 3-month average", unit="USD", points=points)


def _add_months(month: str, offset: int) -> str:
    current = date.fromisoformat(f"{month}-01")
    index = current.year * 12 + current.month - 1 + offset
    year, zero_month = divmod(index, 12)
    next_month = zero_month + 1
    return date(year, next_month, min(current.day, monthrange(year, next_month)[1])).strftime(
        "%Y-%m"
    )
