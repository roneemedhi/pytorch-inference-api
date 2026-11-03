from __future__ import annotations

from inference_api.auth import _lookup_tier


def test_api_key_lookup_resolves_configured_tier() -> None:
    assert _lookup_tier("a" * 32, {"a" * 32: "pro"}) == "pro"


def test_api_key_lookup_rejects_unknown_key() -> None:
    assert _lookup_tier("b" * 32, {"a" * 32: "pro"}) is None
