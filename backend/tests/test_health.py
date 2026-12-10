"""Smoke tests for FastAPI application boot, health endpoint, and OpenAPI schema."""

from fastapi.testclient import TestClient

from app.core.database import reset_db_manager
from app.main import create_app


def test_health_endpoint_returns_ok(tmp_path) -> None:
    reset_db_manager(f"sqlite:///{tmp_path / 'health.db'}")
    app = create_app()
    with TestClient(app) as client:
        response = client.get("/api/v1/health")
        assert response.status_code == 200
        assert "X-Request-ID" in response.headers

        payload = response.json()
        assert payload["status"] == "ok"
        assert payload["service"] == "ridewise-backend"
        assert "version" in payload
        assert "timestamp" in payload


def test_openapi_schema_loads(tmp_path) -> None:
    reset_db_manager(f"sqlite:///{tmp_path / 'openapi.db'}")
    app = create_app()
    with TestClient(app) as client:
        response = client.get("/openapi.json")
        assert response.status_code == 200
        schema = response.json()
        assert schema["info"]["title"] == "RideWise API"
        assert "/api/v1/health" in schema["paths"]
        assert "/api/v1/rides/compare" in schema["paths"]
        assert "/api/v1/bookings/redirect" in schema["paths"]
