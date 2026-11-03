from __future__ import annotations

import asyncio
from typing import Any

from inference_api.metrics import Metrics
from inference_api.queue import InferenceQueue


class FakeModel:
    ready = True
    device_name = "cpu"

    def __init__(self) -> None:
        self.batch_calls: list[list[bytes]] = []

    def predict_batch(self, image_bytes: list[bytes], *, top_k: int, max_image_pixels: int):
        self.batch_calls.append(image_bytes)
        return [[{"label": item.decode(), "score": 1.0}] for item in image_bytes]


def test_queue_batches_requests_and_preserves_order() -> None:
    async def scenario() -> None:
        model = FakeModel()
        metrics = Metrics()
        queue = InferenceQueue(
            model=model,  # type: ignore[arg-type]
            metrics=metrics,
            capacity=8,
            batch_size=4,
            batch_wait_ms=50,
            request_timeout_seconds=1,
            top_k=1,
            max_image_pixels=1_000,
        )
        await queue.start()
        try:
            first, second = await asyncio.gather(
                queue.submit(b"first"),
                queue.submit(b"second"),
            )
            assert first[0]["label"] == "first"
            assert second[0]["label"] == "second"
            assert model.batch_calls == [[b"first", b"second"]]
        finally:
            await queue.stop()
        snapshot = metrics.snapshot(queue_depth=queue.queue.qsize(), queue_capacity=queue.capacity, model=model)
        assert snapshot["inferences_total"] == 2
        assert snapshot["batching"]["batches_total"] == 1

    asyncio.run(scenario())
