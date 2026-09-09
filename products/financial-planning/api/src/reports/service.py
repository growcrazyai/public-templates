import csv
from collections import defaultdict
from io import StringIO

from sqlalchemy import Engine, text

from src.budgets.service import ALL_CATEGORIES, category_kind
from src.events.models import TransactionCategory, TransactionPublic
from src.reports.models import MonthlyStatement, StatementRow, StatementTotals


def memory_statement(transactions: list[TransactionPublic], month: str) -> MonthlyStatement:
    totals: dict[TransactionCategory, float] = defaultdict(float)
    for transaction in transactions:
        if transaction.date.strftime("%Y-%m") == month:
            totals[transaction.category] += transaction.amount
    return build_statement(month, totals)


def sql_statement(engine: Engine, month: str) -> MonthlyStatement:
    with engine.connect() as connection:
        rows = (
            connection.execute(
                text(
                    """SELECT category, SUM(amount) AS total FROM transactions
                WHERE to_char(posted_on, 'YYYY-MM')=:month GROUP BY category"""
                ),
                {"month": month},
            )
            .mappings()
            .all()
        )
    return build_statement(month, {row["category"]: float(row["total"]) for row in rows})


def build_statement(
    month: str, signed_totals: dict[TransactionCategory, float]
) -> MonthlyStatement:
    rows = [
        StatementRow(
            category=category,
            kind=category_kind(category),
            total=round(
                signed_totals.get(category, 0)
                if category_kind(category) == "income"
                else abs(signed_totals.get(category, 0)),
                2,
            ),
        )
        for category in ALL_CATEGORIES
    ]
    income = round(sum(row.total for row in rows if row.kind == "income"), 2)
    expenses = round(sum(row.total for row in rows if row.kind == "expense"), 2)
    return MonthlyStatement(
        month=month,
        rows=rows,
        totals=StatementTotals(income=income, expenses=expenses, net=round(income - expenses, 2)),
    )


def statement_csv(statement: MonthlyStatement) -> str:
    output = StringIO()
    writer = csv.writer(output, lineterminator="\n")
    writer.writerow(["category", "kind", "amount"])
    for row in statement.rows:
        writer.writerow([row.category, row.kind, f"{row.total:.2f}"])
    writer.writerow(["total_income", "", f"{statement.totals.income:.2f}"])
    writer.writerow(["total_expenses", "", f"{statement.totals.expenses:.2f}"])
    writer.writerow(["net", "", f"{statement.totals.net:.2f}"])
    return output.getvalue()
