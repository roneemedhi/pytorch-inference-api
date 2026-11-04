from __future__ import annotations

import json
import os
from dataclasses import dataclass


DEFAULT_TIER_LIMITS = {
    "starter": 60,
    "pro": 600,
    "enterprise": 6_000,
}


def _positive_int(name: str, default: int, *, maximum: int | None = None) -> int:
    raw = os.getenv(name, str(default))
    try:
        value = int(raw)
    except ValueError as exc:
        raise RuntimeError(f"{name} must be an integer.") from exc
    if value < 1 or (maximum is not None and value > maximum):
        raise RuntimeError(f"{name} must be between 1 and {maximum or 'infinity'}.")
    return value


def _api_keys() -> dict[str, str]:
    raw = os.getenv("API_KEYS_JSON", "")
    if not raw:
        return {}
    try:
        parsed = json.loads(raw)
    except json.JSONDecodeError as exc:
        raise RuntimeError("API_KEYS_JSON must contain a valid JSON object.") from exc
    if not isinstance(parsed, dict) or not parsed:
        raise RuntimeError("API_KEYS_JSON must be a non-empty object of API keys to tiers.")
    valid_tiers = set(DEFAULT_TIER_LIMITS)
    result: dict[str, str] = {}
    for key, tier in parsed.items():
        if not isinstance(key, str) or len(key) < 24:
            raise RuntimeError("Every API key must be a string of at least 24 characters.")
        if not isinstance(tier, str) or tier not in valid_tiers:
            raise RuntimeError(f"API key tiers must be one of: {', '.join(sorted(valid_tiers))}.")
        result[key] = tier
    return result


@dataclass(frozen=True)
class Settings:
    redis_url: str | None
    api_keys: dict[str, str]
    demo_mode: bool
    tier_limits: dict[str, int]
    rate_window_seconds: int
    queue_capacity: int
    batch_size: int
    batch_wait_ms: int
    request_timeout_seconds: float
    top_k: int
    max_image_bytes: int
    max_image_pixels: int

    @classmethod
    def from_env(cls) -> "Settings":
        keys = _api_keys()
        limits = {
            tier: _positive_int(f"RATE_LIMIT_{tier.upper()}", default)
            for tier, default in DEFAULT_TIER_LIMITS.items()
        }
        timeout_raw = os.getenv("INFERENCE_TIMEOUT_SECONDS", "30")
        try:
            timeout = float(timeout_raw)
        except ValueError as exc:
            raise RuntimeError("INFERENCE_TIMEOUT_SECONDS must be numeric.") from exc
        if timeout <= 0:
            raise RuntimeError("INFERENCE_TIMEOUT_SECONDS must be positive.")
        return cls(
            redis_url=os.getenv("REDIS_URL") or None,
            api_keys=keys,
            demo_mode=os.getenv("DEMO_MODE", "false").strip().lower() in {"1", "true", "yes"},
            tier_limits=limits,
            rate_window_seconds=_positive_int("RATE_WINDOW_SECONDS", 60, maximum=86_400),
            queue_capacity=_positive_int("INFERENCE_QUEUE_CAPACITY", 128, maximum=10_000),
            batch_size=_positive_int("INFERENCE_BATCH_SIZE", 8, maximum=256),
            batch_wait_ms=_positive_int("INFERENCE_BATCH_WAIT_MS", 12, maximum=1_000),
            request_timeout_seconds=timeout,
            top_k=_positive_int("INFERENCE_TOP_K", 5, maximum=10),
            max_image_bytes=_positive_int("MAX_IMAGE_BYTES", 5 * 1024 * 1024),
            max_image_pixels=_positive_int("MAX_IMAGE_PIXELS", 20_000_000),
        )
