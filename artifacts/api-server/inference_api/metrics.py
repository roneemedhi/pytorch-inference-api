from __future__ import annotations

import os
import time
from collections import deque
from threading import Lock
from typing import Any

import psutil


class Metrics:
    def __init__(self) -> None:
        self.started_at = time.monotonic()
        self._lock = Lock()
        self._latencies_ms: deque[float] = deque(maxlen=2_000)
        self._requests = 0
        self._inferences = 0
        self._errors = 0
        self._batches = 0
        self._items_batched = 0

    def record_request(self, latency_ms: float, *, error: bool) -> None:
        with self._lock:
            self._requests += 1
            self._latencies_ms.append(latency_ms)
            self._errors += int(error)

    def record_batch(self, items: int) -> None:
        with self._lock:
            self._batches += 1
            self._items_batched += items
            self._inferences += items

    @staticmethod
    def _percentile(values: list[float], percentile: float) -> float:
        if not values:
            return 0.0
        ordered = sorted(values)
        index = min(len(ordered) - 1, int((len(ordered) - 1) * percentile))
        return round(ordered[index], 2)

    def snapshot(self, *, queue_depth: int, queue_capacity: int, model: Any) -> dict[str, Any]:
        with self._lock:
            latencies = list(self._latencies_ms)
            requests = self._requests
            inferences = self._inferences
            errors = self._errors
            batches = self._batches
            items_batched = self._items_batched
        process = psutil.Process(os.getpid())
        virtual_memory = psutil.virtual_memory()
        return {
            "uptime_seconds": round(time.monotonic() - self.started_at, 2),
            "requests_total": requests,
            "inferences_total": inferences,
            "errors_total": errors,
            "error_rate": round(errors / requests, 4) if requests else 0.0,
            "latency_ms": {
                "p50": self._percentile(latencies, 0.50),
                "p95": self._percentile(latencies, 0.95),
                "p99": self._percentile(latencies, 0.99),
                "average": round(sum(latencies) / len(latencies), 2) if latencies else 0.0,
                "samples": len(latencies),
            },
            "batching": {
                "batches_total": batches,
                "items_batched": items_batched,
                "average_batch_size": round(items_batched / batches, 2) if batches else 0.0,
            },
            "queue": {"depth": queue_depth, "capacity": queue_capacity},
            "memory": {
                "process_rss_bytes": process.memory_info().rss,
                "system_used_bytes": virtual_memory.used,
                "system_total_bytes": virtual_memory.total,
                "system_percent": virtual_memory.percent,
            },
            "model": {
                "ready": bool(model and model.ready),
                "name": "ResNet-18 (ImageNet-1K)",
                "device": model.device_name if model else None,
            },
        }
