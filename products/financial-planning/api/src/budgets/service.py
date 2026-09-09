from collections import defaultdict

from sqlalchemy import Engine, text

from src.budgets.models import BudgetKind, BudgetPublic, BudgetUpdate
from src.errors import AppError
from src.events.models import TransactionCategory, TransactionPublic

INCOME_CATEGORIES = {"salary", "consulting"}
ALL_CATEGORIES: tuple[TransactionCategory, ...] = (
    "salary",
    "consulting",
    "housing",
    "groceries",
    "transport",
    "utilities",
    "insurance",
    "software",
    "travel",
)


def category_kind(category: TransactionCategory) -> BudgetKind:
    return "income" if category in INCOME_CATEGORIES else "expense"


def comparable_actual(category: TransactionCategory, signed_actual: float) -> float:
    return round(signed_actual if category in INCOME_CATEGORIES else abs(signed_actual), 2)


def calculate_variance(category: TransactionCategory, budget: float, actual: float) -> float:
    comparable = comparable_actual(category, actual)
    return round(comparable - budget if category in INCOME_CATEGORIES else budget - comparable, 2)


def memory_budgets(
    budgets: list[BudgetPublic], transactions: list[TransactionPublic], month: str
) -> list[BudgetPublic]:
    actuals: dict[TransactionCategory, float] = defaultdict(float)
    for transaction in transactions:
        if transaction.date.strftime("%Y-%m") == month:
            actuals[transaction.category] += transaction.amount
    return [
        budget.model_copy(
            update={
                "actual": comparable_actual(budget.category, actuals[budget.category]),
                "variance": calculate_variance(
                    budget.category, budget.amount, actuals[budget.category]
                ),
            }
        )
        for budget in sorted(budgets, key=lambda item: ALL_CATEGORIES.index(item.category))
        if budget.month == month
    ]


def sql_budgets(engine: Engine, month: str) -> list[BudgetPublic]:
    with engine.connect() as connection:
        budgets = (
            connection.execute(
                text("SELECT month, category, amount, version FROM budgets WHERE month=:month"),
                {"month": month},
            )
            .mappings()
            .all()
        )
        actual_rows = (
            connection.execute(
                text(
                    """SELECT category, COALESCE(SUM(amount), 0) AS actual FROM transactions
                WHERE to_char(posted_on, 'YYYY-MM')=:month GROUP BY category"""
                ),
                {"month": month},
            )
            .mappings()
            .all()
        )
    actuals = {str(row["category"]): float(row["actual"]) for row in actual_rows}
    result = [
        BudgetPublic(
            month=str(row["month"]),
            category=row["category"],
            kind=category_kind(row["category"]),
            amount=float(row["amount"]),
            actual=comparable_actual(row["category"], actuals.get(str(row["category"]), 0)),
            variance=calculate_variance(
                row["category"], float(row["amount"]), actuals.get(str(row["category"]), 0)
            ),
            version=int(row["version"]),
        )
        for row in budgets
    ]
    return sorted(result, key=lambda item: ALL_CATEGORIES.index(item.category))


def sql_update_budget(
    engine: Engine, month: str, category: TransactionCategory, update: BudgetUpdate
) -> BudgetPublic | None:
    with engine.begin() as connection:
        changed = connection.execute(
            text(
                """UPDATE budgets SET amount=:amount, version=version + 1
                WHERE month=:month AND category=:category AND version=:expected_version
                RETURNING version"""
            ),
            {"month": month, "category": category, **update.model_dump()},
        ).scalar_one_or_none()
        if changed is None:
            exists = connection.execute(
                text("SELECT version FROM budgets WHERE month=:month AND category=:category"),
                {"month": month, "category": category},
            ).scalar_one_or_none()
            if exists is not None:
                raise AppError(409, "concurrent_edit", "This budget changed in another session")
            return None
    return next(item for item in sql_budgets(engine, month) if item.category == category)
