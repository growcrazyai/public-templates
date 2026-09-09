from datetime import datetime

from fastapi.testclient import TestClient

from src.db.engine import MemoryRepository
from src.events.models import EventCreate


def sample_events() -> list[EventCreate]:
    return [
        EventCreate(
            external_id="north-1",
            occurred_at=datetime.fromisoformat("2026-09-01T10:00:00+00:00"),
            name="North intake",
            category="review",
            region="north",
            value=100,
        ),
        EventCreate(
            external_id="north-2",
            occurred_at=datetime.fromisoformat("2026-09-01T11:00:00+00:00"),
            name="North follow-up",
            category="review",
            region="north",
            value=50,
        ),
        EventCreate(
            external_id="south-1",
            occurred_at=datetime.fromisoformat("2026-09-02T10:00:00+00:00"),
            name="South intake",
            category="repair",
            region="south",
            value=80,
        ),
    ]


def test_aggregate_totals_reconcile_and_conditional_get_is_304(
    client: TestClient, repository: MemoryRepository
) -> None:
    repository.add_events(sample_events())
    response = client.get("/api/aggregates/summary")
    assert response.status_code == 200
    assert response.json()["data"] == {
        "eventCount": 3,
        "totalValue": 230.0,
        "averageValue": 76.6667,
        "freshnessAt": "2026-09-02T10:00:00Z",
    }
    etag = response.headers["etag"]
    assert response.headers["cache-control"] == "public, max-age=30, stale-while-revalidate=300"
    assert client.get("/api/aggregates/summary", headers={"If-None-Match": etag}).status_code == 304

    repository.add_events(
        [
            EventCreate(
                external_id="west-1",
                occurred_at=datetime.fromisoformat("2026-09-03T10:00:00+00:00"),
                name="West review",
                category="inspection",
                region="west",
                value=20,
            )
        ]
    )
    changed = client.get("/api/aggregates/summary", headers={"If-None-Match": etag})
    assert changed.status_code == 200
    assert changed.headers["etag"] != etag
    assert changed.json()["data"]["totalValue"] == 250.0


def test_timeseries_and_breakdown_name_units_bucket_and_partial_period(
    client: TestClient, repository: MemoryRepository
) -> None:
    repository.add_events(sample_events())
    timeseries = client.get("/api/aggregates/timeseries", params={"interval": "day"}).json()
    assert timeseries["meta"] == {"bucketTimezone": "UTC", "interval": "day", "unit": "events"}
    assert timeseries["data"][0]["partial"] is False
    assert timeseries["data"][-1]["partial"] is True
    breakdown = client.get("/api/aggregates/breakdown").json()
    assert sum(item["eventCount"] for item in breakdown["data"]) == 3
    assert breakdown["data"] == [
        {"category": "handoff", "eventCount": 0},
        {"category": "inspection", "eventCount": 0},
        {"category": "repair", "eventCount": 1},
        {"category": "review", "eventCount": 2},
    ]


def test_aggregate_date_ranges_are_bounded(client: TestClient) -> None:
    response = client.get(
        "/api/aggregates/summary",
        params={"start": "2024-01-01T00:00:00Z", "end": "2026-01-02T00:00:00Z"},
    )
    assert response.status_code == 400
    assert response.json()["error"]["code"] == "validation_error"
    assert response.json()["error"]["fields"]["end"]
