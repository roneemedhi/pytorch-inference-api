from __future__ import annotations

import hashlib
import hmac
import logging
import math
import time
import uuid
from dataclasses import dataclass
from typing import Any

from fastapi import HTTPException, Request
from redis.asyncio import Redis
from redis.exceptions import RedisError

logger = logging.getLogger("inference_api.auth")

SLIDING_WINDOW_LUA = """
local now = tonumber(ARGV[1])
local window_ms = tonumber(ARGV[2])
local limit = tonumber(ARGV[3])
local member = ARGV[4]
redis.call('ZREMRANGEBYSCORE', KEYS[1], '-inf', now - window_ms)
local count = redis.call('ZCARD', KEYS[1])
if count >= limit then
  local oldest = redis.call('ZRANGE', KEYS[1], 0, 0, 'WITHSCORES')
  local retry_ms = window_ms
  if oldest[2] then
    retry_ms = math.max(1, window_ms - (now - tonumber(oldest[2])))
  end
  return {0, count, math.ceil(retry_ms / 1000)}
end
redis.call('ZADD', KEYS[1], now, member)
redis.call('PEXPIRE', KEYS[1], window_ms)
return {1, count + 1, 0}
"""


@dataclass(frozen=True)
class AuthenticatedClient:
    key_fingerprint: str
    tier: str


def _lookup_tier(presented_key: str, configured_keys: dict[str, str]) -> str | None:
    matched_tier: str | None = None
    for configured_key, tier in configured_keys.items():
        if hmac.compare_digest(presented_key, configured_key):
            matched_tier = tier
    return matched_tier


async def require_api_key(request: Request) -> AuthenticatedClient:
    settings: Any = request.app.state.settings
    configured_keys = settings.api_keys
    if not configured_keys:
        raise HTTPException(status_code=503, detail="API key authentication is not configured.")
    presented_key = request.headers.get("x-api-key", "")
    tier = _lookup_tier(presented_key, configured_keys) if presented_key else None
    if tier is None:
        raise HTTPException(status_code=401, detail="A valid X-API-Key header is required.")

    redis: Redis | None = request.app.state.redis
    if redis is None:
        raise HTTPException(status_code=503, detail="Rate-limit storage is unavailable.")
    limit = settings.tier_limits[tier]
    window_ms = settings.rate_window_seconds * 1_000
    now_ms = int(time.time() * 1_000)
    fingerprint = hashlib.sha256(presented_key.encode("utf-8")).hexdigest()
    key = f"inference:rate:{fingerprint}"
    try:
        allowed, count, retry_after = await redis.eval(
            SLIDING_WINDOW_LUA,
            1,
            key,
            now_ms,
            window_ms,
            limit,
            str(uuid.uuid4()),
        )
    except RedisError as exc:
        logger.error("Redis rate-limit check failed: %s", type(exc).__name__)
        raise HTTPException(status_code=503, detail="Rate-limit storage is unavailable.") from exc

    request.state.rate_limit = {
        "limit": limit,
        "remaining": max(0, limit - int(count)),
        "tier": tier,
    }
    if not int(allowed):
        raise HTTPException(
            status_code=429,
            detail="Subscription tier rate limit exceeded.",
            headers={"Retry-After": str(max(1, int(math.ceil(retry_after))))},
        )
    return AuthenticatedClient(key_fingerprint=fingerprint, tier=tier)
