from typing import Annotated

from fastapi import APIRouter, Path, Query

from src.budgets.models import BudgetCollection, BudgetEnvelope, BudgetUpdate
from src.db.engine import Repository
from src.envelope import ERROR_RESPONSES
from src.errors import AppError
from src.events.models import TransactionCategory


def create_routes(repository: Repository) -> APIRouter:
    router = APIRouter(prefix="/api/budgets", tags=["budgets"])

    @router.get("", response_model=BudgetCollection, responses=ERROR_RESPONSES)
    def list_budgets(month: Annotated[str, Query(pattern=r"^\d{4}-\d{2}$")]) -> BudgetCollection:
        return BudgetCollection(
            data=repository.list_budgets(month),
            page_info={"nextCursor": None, "hasMore": False},
        )

    @router.put("/{month}/{category}", response_model=BudgetEnvelope, responses=ERROR_RESPONSES)
    def update_budget(
        month: Annotated[str, Path(pattern=r"^\d{4}-\d{2}$")],
        category: TransactionCategory,
        update: BudgetUpdate,
    ) -> BudgetEnvelope:
        budget = repository.update_budget(month, category, update)
        if budget is None:
            raise AppError(404, "not_found", "Budget row not found")
        return BudgetEnvelope(data=budget)

    return router
