from __future__ import annotations

from contextlib import asynccontextmanager
from types import SimpleNamespace
from typing import AsyncIterator

from fastapi import FastAPI
from fastapi.testclient import TestClient

from inference_api.main import create_app
from inference_api.metrics import Metrics


def test_demo_fixture_routes_return_safe_simulations() -> None:
    app = create_app()

    @asynccontextmanager
    async def lifespan(test_app: FastAPI) -> AsyncIterator[None]:
        test_app.state.settings = SimpleNamespace(
            demo_mode=True,
            api_keys={},
            tier_limits={"starter": 60, "pro": 600, "enterprise": 6_000},
            rate_window_seconds=60,
        )
        test_app.state.metrics = Metrics()
        yield

    app.router.lifespan_context = lifespan
    with TestClient(app) as client:
        fixtures = client.get("/demo/api/fixtures")
        assert fixtures.status_code == 200
        data = fixtures.json()
        assert data["mode"] == "demo-fixtures"
        assert data["tiers"][0]["live_demo_key"] is True

        result = client.post("/demo/api/simulate", json={"scenario_id": "invalid_key"})
        assert result.status_code == 200
        assert result.json()["executed"] is False
        assert result.json()["scenario"]["status_code"] == 401

        missing = client.post("/demo/api/simulate", json={"scenario_id": "unknown"})
        assert missing.status_code == 404


def test_demo_fixture_routes_are_hidden_outside_demo_mode() -> None:
    app = create_app()

    @asynccontextmanager
    async def lifespan(test_app: FastAPI) -> AsyncIterator[None]:
        test_app.state.settings = SimpleNamespace(demo_mode=False)
        test_app.state.metrics = Metrics()
        yield

    app.router.lifespan_context = lifespan
    with TestClient(app) as client:
        assert client.get("/demo/api/fixtures").status_code == 404
        assert client.post("/demo/api/simulate", json={"scenario_id": "success"}).status_code == 404
