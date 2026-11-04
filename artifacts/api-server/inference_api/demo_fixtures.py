from __future__ import annotations

from copy import deepcopy
from typing import Any

from .config import Settings


SAMPLE_METRICS = [
    {"label": "−25m", "requests": 17, "p95_ms": 142.0, "queue_depth": 1, "error_rate": 0.0, "batch_size": 1},
    {"label": "−20m", "requests": 24, "p95_ms": 156.0, "queue_depth": 3, "error_rate": 0.0, "batch_size": 2},
    {"label": "−15m", "requests": 31, "p95_ms": 188.0, "queue_depth": 6, "error_rate": 0.032, "batch_size": 4},
    {"label": "−10m", "requests": 22, "p95_ms": 163.0, "queue_depth": 2, "error_rate": 0.0, "batch_size": 2},
    {"label": "−5m", "requests": 38, "p95_ms": 211.0, "queue_depth": 8, "error_rate": 0.026, "batch_size": 6},
    {"label": "Now", "requests": 29, "p95_ms": 174.0, "queue_depth": 3, "error_rate": 0.0, "batch_size": 3},
]

SCENARIOS: list[dict[str, Any]] = [
    {
        "id": "success",
        "title": "Valid starter request",
        "area": "Authentication",
        "description": "A demo key is accepted and the API returns a sample classification response.",
        "method": "POST",
        "path": "/v1/classify",
        "request_headers": {
            "X-API-Key": "demo-starter-key",
            "Content-Type": "application/json",
        },
        "request_body": {"image_base64": "<sample image payload>"},
        "status_code": 200,
        "response_headers": {},
        "response_body": {
            "model": "resnet18-imagenet1k-v1",
            "device": "cpu",
            "predictions": [
                {"label": "golden retriever", "score": 0.842},
                {"label": "Labrador retriever", "score": 0.091},
                {"label": "tennis ball", "score": 0.027},
            ],
            "processing_ms": 18.42,
        },
        "note": "This is a fixture response. Run Live inference to get predictions from the loaded model.",
    },
    {
        "id": "invalid_key",
        "title": "Unknown API key",
        "area": "Authentication",
        "description": "An unrecognized key is rejected before inference.",
        "method": "POST",
        "path": "/v1/classify",
        "request_headers": {
            "X-API-Key": "invalid-demo-key",
            "Content-Type": "application/json",
        },
        "request_body": {"image_base64": "<sample image payload>"},
        "status_code": 401,
        "response_headers": {},
        "response_body": {"detail": "A valid X-API-Key header is required."},
        "note": "No model work is queued for an unauthenticated request.",
    },
    {
        "id": "rate_limited",
        "title": "Subscription limit reached",
        "area": "Rate limiting",
        "description": "The sliding window blocks a request after its tier allowance is used.",
        "method": "POST",
        "path": "/v1/classify",
        "request_headers": {
            "X-API-Key": "demo-starter-key",
            "Content-Type": "application/json",
        },
        "request_body": {"image_base64": "<sample image payload>"},
        "status_code": 429,
        "response_headers": {"Retry-After": "60"},
        "response_body": {"detail": "Subscription tier rate limit exceeded."},
        "note": "Simulated only; this does not consume the live demo-key quota.",
    },
    {
        "id": "queue_full",
        "title": "Inference queue full",
        "area": "Batch queue",
        "description": "The bounded queue rejects new work rather than growing without limit.",
        "method": "POST",
        "path": "/v1/classify",
        "request_headers": {
            "X-API-Key": "demo-starter-key",
            "Content-Type": "application/json",
        },
        "request_body": {"image_base64": "<sample image payload>"},
        "status_code": 429,
        "response_headers": {},
        "response_body": {"detail": "Inference queue is full; retry shortly."},
        "note": "Simulated only; the live queue is not overloaded.",
    },
    {
        "id": "redis_unavailable",
        "title": "Rate-limit store unavailable",
        "area": "Redis dependency",
        "description": "Production requests fail closed when Redis cannot enforce the subscription limit.",
        "method": "POST",
        "path": "/v1/classify",
        "request_headers": {
            "X-API-Key": "<configured production key>",
            "Content-Type": "application/json",
        },
        "request_body": {"image_base64": "<sample image payload>"},
        "status_code": 503,
        "response_headers": {},
        "response_body": {"detail": "Rate-limit storage is unavailable."},
        "note": "Fixture only. Demo mode uses its own process-local limiter.",
    },
    {
        "id": "model_not_ready",
        "title": "Model not ready",
        "area": "Model availability",
        "description": "Inference is rejected until the model and worker queue have initialized.",
        "method": "POST",
        "path": "/v1/classify",
        "request_headers": {
            "X-API-Key": "demo-starter-key",
            "Content-Type": "application/json",
        },
        "request_body": {"image_base64": "<sample image payload>"},
        "status_code": 503,
        "response_headers": {},
        "response_body": {"detail": "Inference model is not ready."},
        "note": "Simulated only; the live model is not changed.",
    },
    {
        "id": "batch_burst",
        "title": "Concurrent batch burst",
        "area": "Batch queue",
        "description": "Concurrent requests can be collected into one tensor batch by the queue worker.",
        "method": "POST × 6",
        "path": "/v1/classify",
        "request_headers": {"X-API-Key": "demo-starter-key"},
        "request_body": {"concurrent_requests": 6, "image_base64": "<six sample image payloads>"},
        "status_code": 200,
        "response_headers": {},
        "response_body": {
            "requests_completed": 6,
            "batches_processed": 1,
            "average_batch_size": 6,
            "queue_depth_after_run": 0,
        },
        "note": "This fixture is illustrative. Use the live burst control to send actual concurrent requests.",
    },
]


def build_demo_fixtures(settings: Settings) -> dict[str, Any]:
    scenarios = deepcopy(SCENARIOS)
    for scenario in scenarios:
        if scenario["id"] == "success":
            limit = settings.tier_limits["starter"]
            scenario["response_headers"] = {
                "X-RateLimit-Limit": str(limit),
                "X-RateLimit-Remaining": str(max(0, limit - 1)),
                "X-RateLimit-Tier": "starter",
            }
        elif scenario["id"] == "rate_limited":
            scenario["response_headers"] = {
                "Retry-After": str(settings.rate_window_seconds),
            }
    return {
        "mode": "demo-fixtures",
        "notice": "These are safe, scripted examples. They do not call inference or change live counters.",
        "tiers": [
            {
                "name": name,
                "requests_per_window": limit,
                "window_seconds": settings.rate_window_seconds,
                "live_demo_key": name == "starter",
            }
            for name, limit in settings.tier_limits.items()
        ],
        "scenarios": scenarios,
        "sample_metrics": deepcopy(SAMPLE_METRICS),
    }


def find_demo_scenario(settings: Settings, scenario_id: str) -> dict[str, Any] | None:
    fixtures = build_demo_fixtures(settings)
    for scenario in fixtures["scenarios"]:
        if scenario["id"] == scenario_id:
            return {
                "mode": "simulation",
                "executed": False,
                "scenario": scenario,
            }
    return None
