from __future__ import annotations

from types import SimpleNamespace

from inference_api.demo_fixtures import build_demo_fixtures, find_demo_scenario


def demo_settings() -> SimpleNamespace:
    return SimpleNamespace(
        tier_limits={"starter": 60, "pro": 600, "enterprise": 6_000},
        rate_window_seconds=60,
    )


def test_demo_fixtures_cover_all_inference_api_features() -> None:
    fixtures = build_demo_fixtures(demo_settings())  # type: ignore[arg-type]

    assert [tier["name"] for tier in fixtures["tiers"]] == ["starter", "pro", "enterprise"]
    assert [tier["live_demo_key"] for tier in fixtures["tiers"]] == [True, False, False]
    assert len(fixtures["sample_metrics"]) >= 5
    assert {
        "Authentication",
        "Rate limiting",
        "Batch queue",
        "Redis dependency",
        "Model availability",
    } <= {scenario["area"] for scenario in fixtures["scenarios"]}
    assert all("status_code" in scenario and "response_body" in scenario for scenario in fixtures["scenarios"])


def test_demo_fixture_limits_follow_runtime_settings() -> None:
    settings = demo_settings()
    settings.tier_limits["starter"] = 12
    settings.rate_window_seconds = 30

    fixtures = build_demo_fixtures(settings)  # type: ignore[arg-type]
    success = next(s for s in fixtures["scenarios"] if s["id"] == "success")
    limited = next(s for s in fixtures["scenarios"] if s["id"] == "rate_limited")

    assert fixtures["tiers"][0]["requests_per_window"] == 12
    assert success["response_headers"]["X-RateLimit-Limit"] == "12"
    assert success["response_headers"]["X-RateLimit-Remaining"] == "11"
    assert limited["response_headers"]["Retry-After"] == "30"


def test_scenario_simulation_is_explicitly_non_executing() -> None:
    result = find_demo_scenario(demo_settings(), "batch_burst")  # type: ignore[arg-type]

    assert result is not None
    assert result["mode"] == "simulation"
    assert result["executed"] is False
    assert result["scenario"]["response_body"]["requests_completed"] == 6
    assert find_demo_scenario(demo_settings(), "missing") is None  # type: ignore[arg-type]
