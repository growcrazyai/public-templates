from pathlib import Path
from typing import cast

from fastapi.testclient import TestClient
from httpx import Response

from src.db.engine import MemoryRepository

FIXTURES = Path(__file__).parents[1] / "src" / "seed"


def upload(client: TestClient, name: str, key: str) -> Response:
    return cast(
        Response,
        client.post(
            "/api/ingestions",
            headers={"Idempotency-Key": key},
            files={"file": (name, (FIXTURES / name).read_bytes(), "text/csv")},
        ),
    )


def test_ingestion_returns_partial_result_and_conflict_envelope(client: TestClient) -> None:
    response = upload(client, "sample-events-mixed.csv", "mixed-proof")
    assert response.status_code == 201
    body = response.json()["data"]
    assert (body["acceptedCount"], body["rejectedCount"], body["duplicateCount"]) == (32, 5, 3)
    assert body["status"] == "partially-succeeded"

    conflict = upload(client, "sample-events-mixed.csv", "mixed-proof")
    assert conflict.status_code == 409
    assert set(conflict.json()["error"]) == {"code", "message", "requestId"}
    assert conflict.json()["error"]["code"] == "idempotency_conflict"


def test_validation_and_not_found_use_one_error_shape(client: TestClient) -> None:
    invalid = client.post(
        "/api/ingestions",
        headers={"Idempotency-Key": "bad-file"},
        files={"file": ("events.txt", b"not,csv", "text/plain")},
    )
    assert invalid.status_code == 400
    assert invalid.json()["error"]["fields"]["file"]

    missing = client.get("/api/events/event-that-does-not-exist")
    assert missing.status_code == 404
    assert missing.json()["error"]["code"] == "not_found"


def test_event_filters_are_bounded_allowlisted_and_keyset_paginated(
    client: TestClient, repository: MemoryRepository
) -> None:
    upload(client, "sample-events.csv", "valid-proof")
    response = client.get(
        "/api/events",
        params={"category": "repair", "region": "north", "sort": "value_desc", "limit": 12},
    )
    assert response.status_code == 200
    payload = response.json()
    assert 0 < len(payload["data"]) <= 12
    assert payload["pageInfo"]["nextCursor"]
    assert all(
        item["category"] == "repair" and item["region"] == "north" for item in payload["data"]
    )
    assert payload["data"] == sorted(payload["data"], key=lambda row: (-row["value"], row["id"]))

    invalid_sort = client.get("/api/events", params={"sort": "drop_table"})
    assert invalid_sort.status_code == 400
    assert invalid_sort.json()["error"]["fields"]["sort"]
    assert len(repository.events) == 600
