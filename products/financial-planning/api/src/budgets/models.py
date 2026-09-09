from typing import Literal

from pydantic import Field

from src.envelope import ApiModel
from src.events.models import TransactionCategory

BudgetKind = Literal["income", "expense"]


class BudgetPublic(ApiModel):
    month: str = Field(pattern=r"^\d{4}-\d{2}$")
    category: TransactionCategory
    kind: BudgetKind
    amount: float = Field(ge=0)
    actual: float
    variance: float
    version: int = Field(ge=1)


class BudgetUpdate(ApiModel):
    amount: float = Field(ge=0, le=1_000_000)
    expected_version: int = Field(ge=1)


class BudgetEnvelope(ApiModel):
    data: BudgetPublic


class BudgetCollection(ApiModel):
    data: list[BudgetPublic]
    page_info: dict[str, bool | str | None]
