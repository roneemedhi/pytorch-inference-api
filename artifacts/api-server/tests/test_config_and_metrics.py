from __future__ import annotations

import json

import pytest

from inference_api.config import Settings
from inference_api.metrics import Metrics


def test_settings_accept_valid_tier_keys(monkeypatch: pytest.MonkeyPatch) -> None:
    monkeypatch.setenv("API_KEYS_JSON", json.dumps({"a" * 32: "starter"}))
    monkeypatch.setenv("REDIS_URL", "redis://localhost:6379/0")
    settings = Settings.from_env()
    assert settings.api_keys == {"a" * 32: "starter"}
    assert settings.tier_limits["starter"] == 60


def test_settings_reject_short_keys(monkeypatch: pytest.MonkeyPatch) -> None:
    monkeypatch.setenv("API_KEYS_JSON", json.dumps({"short": "starter"}))
    with pytest.raises(RuntimeError, match="at least 24 characters"):
        Settings.from_env()


def test_metrics_track_latency_errors_and_batches() -> None:
    metrics = Metrics()
    metrics.record_request(10, error=False)
    metrics.record_request(20, error=True)
    metrics.record_batch(4)
    snapshot = metrics.snapshot(queue_depth=2, queue_capacity=8, model=None)
    assert snapshot["requests_total"] == 2
    assert snapshot["errors_total"] == 1
    assert snapshot["error_rate"] == 0.5
    assert snapshot["inferences_total"] == 4
    assert snapshot["queue"] == {"depth": 2, "capacity": 8}
