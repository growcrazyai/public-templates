from fastapi.testclient import TestClient


def test_live_ready_metrics_and_openapi_are_mounted(client: TestClient) -> None:
    assert client.get("/health/live").json() == {"status": "live"}
    assert client.get("/health/ready").json() == {"status": "ready", "database": "reachable"}
    metrics = client.get("/metrics")
    assert metrics.status_code == 200
    assert "data_app_ingestion_duration_seconds" in metrics.text
    assert "data_app_ingestion_errors_total" in metrics.text
    contract = client.get("/openapi.json")
    assert contract.status_code == 200
    assert "/api/ingestions" in contract.json()["paths"]
