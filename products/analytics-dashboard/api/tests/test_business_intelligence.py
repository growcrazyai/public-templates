from fastapi.testclient import TestClient

METRIC_CSV = b"""external_id,occurred_at,metric,value,channel,region
rev-1,2026-06-01T10:00:00Z,revenue,100,organic,north
rev-2,2026-06-02T10:00:00Z,revenue,200,paid,south
rev-3,2026-06-03T10:00:00Z,revenue,150,organic,north
rev-4,2026-06-04T10:00:00Z,revenue,250,paid,south
session-1,2026-06-03T11:00:00Z,sessions,80,direct,west
signup-1,2026-06-03T12:00:00Z,signups,12,organic,north
order-1,2026-06-04T12:00:00Z,orders,9,partner,south
"""


def upload_metrics(client: TestClient) -> None:
    response = client.post(
        "/api/ingestions",
        headers={"Idempotency-Key": "metrics-contract"},
        files={"file": ("sample-metrics.csv", METRIC_CSV, "text/csv")},
    )
    assert response.status_code == 201
    assert response.json()["data"]["acceptedCount"] == 7


def test_metric_family_aggregate_reconciles_current_and_previous_periods(
    client: TestClient,
) -> None:
    upload_metrics(client)

    response = client.get(
        "/api/metrics/revenue",
        params={
            "start": "2026-06-03T00:00:00Z",
            "end": "2026-06-04T23:59:59Z",
            "compare": "previous_period",
        },
    )

    assert response.status_code == 200
    assert response.headers["cache-control"] == "public, max-age=30, stale-while-revalidate=300"
    assert response.json()["data"] == {
        "metric": "revenue",
        "unit": "USD",
        "total": 400.0,
        "previousTotal": 300.0,
        "deltaPercentage": 33.3333,
        "points": [
            {"bucket": "2026-06-03", "value": 150.0, "partial": False},
            {"bucket": "2026-06-04", "value": 250.0, "partial": True},
        ],
        "breakdown": [
            {"dimension": "organic", "value": 150.0},
            {"dimension": "paid", "value": 250.0},
        ],
        "period": {
            "start": "2026-06-03T00:00:00Z",
            "end": "2026-06-04T23:59:59Z",
            "comparisonStart": "2026-06-01T00:00:00Z",
            "comparisonEnd": "2026-06-02T23:59:59Z",
            "bucketTimezone": "UTC",
            "interval": "day",
        },
    }


def test_saved_dashboard_crud_and_stale_edit_conflict(client: TestClient) -> None:
    created = client.post(
        "/api/dashboards",
        json={
            "name": "Acquisition pulse",
            "description": "Sessions through completed orders",
            "start": "2026-06-03T00:00:00Z",
            "end": "2026-06-04T23:59:59Z",
            "compare": "previous_period",
            "channel": "organic",
            "region": None,
            "layout": ["sessions", "signups", "orders", "revenue"],
        },
    )
    assert created.status_code == 201
    dashboard = created.json()["data"]
    assert dashboard["version"] == 1

    updated = client.put(
        f"/api/dashboards/{dashboard['id']}",
        json={
            **{key: value for key, value in dashboard.items() if key not in {"id", "version"}},
            "name": "Organic acquisition",
            "expectedVersion": 1,
        },
    )
    assert updated.status_code == 200
    assert updated.json()["data"]["version"] == 2

    stale = client.put(
        f"/api/dashboards/{dashboard['id']}",
        json={
            **{key: value for key, value in dashboard.items() if key not in {"id", "version"}},
            "name": "Stale tab",
            "expectedVersion": 1,
        },
    )
    assert stale.status_code == 409
    assert stale.json()["error"]["code"] == "concurrent_edit"
    assert stale.json()["error"]["requestId"]

    listed = client.get("/api/dashboards")
    assert listed.status_code == 200
    assert [item["name"] for item in listed.json()["data"]] == ["Organic acquisition"]

    deleted = client.delete(f"/api/dashboards/{dashboard['id']}", params={"expectedVersion": 2})
    assert deleted.status_code == 204
    assert client.get(f"/api/dashboards/{dashboard['id']}").status_code == 404
