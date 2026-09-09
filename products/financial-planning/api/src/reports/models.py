from src.budgets.models import BudgetKind
from src.envelope import ApiModel
from src.events.models import TransactionCategory


class StatementRow(ApiModel):
    category: TransactionCategory
    kind: BudgetKind
    total: float


class StatementTotals(ApiModel):
    income: float
    expenses: float
    net: float


class MonthlyStatement(ApiModel):
    month: str
    rows: list[StatementRow]
    totals: StatementTotals


class StatementEnvelope(ApiModel):
    data: MonthlyStatement
