from fastapi.testclient import TestClient

from src.budgets.models import BudgetPublic
from src.budgets.service import calculate_variance
from src.db.engine import MemoryRepository
from src.forecasts.service import trailing_average_projection

TRANSACTIONS = b"""external_id,date,category,amount,account
txn-1,2026-07-01,salary,5000,operating
txn-2,2026-07-03,housing,-1500,operating
txn-3,2026-07-05,groceries,-400,operating
txn-4,2026-07-09,groceries,50,operating
txn-5,2026-08-01,salary,5200,operating
txn-6,2026-08-03,housing,-1550,reserve
"""


def upload_transactions(client: TestClient) -> None:
    response = client.post(
        "/api/ingestions",
        headers={"Idempotency-Key": "financial-contract"},
        files={"file": ("sample-transactions.csv", TRANSACTIONS, "text/csv")},
    )
    assert response.status_code == 201
    assert response.json()["data"]["acceptedCount"] == 6


def test_variance_and_forecast_are_literal_pure_arithmetic() -> None:
    assert calculate_variance("salary", budget=5_000, actual=5_200) == 200
    assert calculate_variance("housing", budget=1_600, actual=-1_550) == 50
    assert trailing_average_projection([100, 130, 160], periods=3) == [130, 130, 130]


def test_transaction_ingest_drives_budget_variance_and_report(
    client: TestClient, repository: MemoryRepository
) -> None:
    upload_transactions(client)
    repository.add_budgets(
        [
            BudgetPublic(
                month="2026-08",
                category="salary",
                kind="income",
                amount=5_000,
                actual=0,
                variance=0,
                version=1,
            ),
            BudgetPublic(
                month="2026-08",
                category="housing",
                kind="expense",
                amount=1_600,
                actual=0,
                variance=0,
                version=1,
            ),
        ]
    )

    budgets = client.get("/api/budgets", params={"month": "2026-08"})
    assert budgets.status_code == 200
    rows = {row["category"]: row for row in budgets.json()["data"]}
    assert rows["salary"]["actual"] == 5_200
    assert rows["salary"]["variance"] == 200
    assert rows["housing"]["actual"] == 1_550
    assert rows["housing"]["variance"] == 50

    report = client.get("/api/reports/monthly", params={"month": "2026-08"})
    assert report.status_code == 200
    assert report.json()["data"]["totals"] == {
        "income": 5_200,
        "expenses": 1_550,
        "net": 3_650,
    }
    csv_report = client.get("/api/reports/monthly.csv", params={"month": "2026-08"})
    assert csv_report.status_code == 200
    assert "total_income,,5200.00" in csv_report.text
    assert "net,,3650.00" in csv_report.text

    transactions = client.get("/api/transactions", params={"month": "2026-08"})
    assert transactions.status_code == 200
    assert len(transactions.json()["data"]) == 2
    bounded = client.get("/api/transactions", params={"start": "2026-07-03", "end": "2026-07-05"})
    assert [row["externalId"] for row in bounded.json()["data"]] == ["txn-3", "txn-2"]


def test_budget_update_uses_version_for_concurrent_edit_conflicts(
    client: TestClient, repository: MemoryRepository
) -> None:
    repository.add_budgets(
        [
            BudgetPublic(
                month="2026-08",
                category="software",
                kind="expense",
                amount=300,
                actual=0,
                variance=300,
                version=3,
            )
        ]
    )
    saved = client.put(
        "/api/budgets/2026-08/software",
        json={"amount": 340, "expectedVersion": 3},
    )
    assert saved.status_code == 200
    assert saved.json()["data"]["version"] == 4

    stale = client.put(
        "/api/budgets/2026-08/software",
        json={"amount": 360, "expectedVersion": 3},
    )
    assert stale.status_code == 409
    assert stale.json()["error"]["code"] == "concurrent_edit"


def test_forecast_endpoint_names_method_and_exposes_actuals_with_projection(
    client: TestClient,
) -> None:
    upload_transactions(client)
    response = client.get("/api/forecasts")
    assert response.status_code == 200
    assert response.json()["data"]["method"] == "Trailing 3-month average"
    assert response.json()["data"]["unit"] == "USD"
    assert response.json()["data"]["points"]
