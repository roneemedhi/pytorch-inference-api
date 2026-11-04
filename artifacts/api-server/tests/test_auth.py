from __future__ import annotations

import asyncio
from types import SimpleNamespace

import pytest
from fastapi import HTTPException

from inference_api.auth import DEMO_API_KEY, _lookup_tier, require_api_key


def test_api_key_lookup_resolves_configured_tier() -> None:
    assert _lookup_tier("a" * 32, {"a" * 32: "pro"}) == "pro"


def test_api_key_lookup_rejects_unknown_key() -> None:
    assert _lookup_tier("b" * 32, {"a" * 32: "pro"}) is None


def test_demo_key_is_limited_by_in_memory_sliding_window() -> None:
    async def scenario() -> None:
        state = SimpleNamespace(
            settings=SimpleNamespace(
                api_keys={},
                demo_mode=True,
                tier_limits={"starter": 1},
                rate_window_seconds=60,
            ),
            redis=None,
            demo_rate_limits={},
            demo_rate_lock=asyncio.Lock(),
        )

        def request():
            return SimpleNamespace(
                app=SimpleNamespace(state=state),
                headers={"x-api-key": DEMO_API_KEY},
                state=SimpleNamespace(),
            )

        client = await require_api_key(request())
        assert client.tier == "starter"
        with pytest.raises(HTTPException) as exceeded:
            await require_api_key(request())
        assert exceeded.value.status_code == 429

    asyncio.run(scenario())


def test_demo_key_is_not_accepted_when_demo_mode_is_off() -> None:
    async def scenario() -> None:
        state = SimpleNamespace(
            settings=SimpleNamespace(api_keys={}, demo_mode=False),
            redis=None,
        )
        request = SimpleNamespace(
            app=SimpleNamespace(state=state),
            headers={"x-api-key": DEMO_API_KEY},
            state=SimpleNamespace(),
        )
        with pytest.raises(HTTPException) as disabled:
            await require_api_key(request)
        assert disabled.value.status_code == 503

    asyncio.run(scenario())
