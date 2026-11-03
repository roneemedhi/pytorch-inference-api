from __future__ import annotations

import asyncio
import logging
import time
from dataclasses import dataclass
from typing import Any

from .metrics import Metrics
from .model import ImageClassifier

logger = logging.getLogger("inference_api.queue")


@dataclass
class InferenceJob:
    image_bytes: bytes
    future: asyncio.Future[list[dict[str, Any]]]
    enqueued_at: float


class InferenceQueue:
    def __init__(
        self,
        *,
        model: ImageClassifier,
        metrics: Metrics,
        capacity: int,
        batch_size: int,
        batch_wait_ms: int,
        request_timeout_seconds: float,
        top_k: int,
        max_image_pixels: int,
    ) -> None:
        self.model = model
        self.metrics = metrics
        self.queue: asyncio.Queue[InferenceJob] = asyncio.Queue(maxsize=capacity)
        self.batch_size = batch_size
        self.batch_wait_seconds = batch_wait_ms / 1_000
        self.request_timeout_seconds = request_timeout_seconds
        self.top_k = top_k
        self.max_image_pixels = max_image_pixels
        self._worker: asyncio.Task[None] | None = None
        self._closing = False

    @property
    def capacity(self) -> int:
        return self.queue.maxsize

    async def start(self) -> None:
        self._closing = False
        self._worker = asyncio.create_task(self._run(), name="inference-batch-worker")

    async def stop(self) -> None:
        self._closing = True
        if self._worker is not None:
            self._worker.cancel()
            try:
                await self._worker
            except asyncio.CancelledError:
                pass
            self._worker = None
        while not self.queue.empty():
            job = self.queue.get_nowait()
            if not job.future.done():
                job.future.set_exception(RuntimeError("Inference service is shutting down."))
            self.queue.task_done()

    async def submit(self, image_bytes: bytes) -> list[dict[str, Any]]:
        if self._closing or self._worker is None:
            raise RuntimeError("Inference queue is not accepting requests.")
        loop = asyncio.get_running_loop()
        future: asyncio.Future[list[dict[str, Any]]] = loop.create_future()
        job = InferenceJob(image_bytes=image_bytes, future=future, enqueued_at=time.monotonic())
        try:
            self.queue.put_nowait(job)
        except asyncio.QueueFull as exc:
            raise asyncio.QueueFull from exc
        return await asyncio.wait_for(future, timeout=self.request_timeout_seconds)

    async def _run(self) -> None:
        while True:
            first = await self.queue.get()
            batch = [first]
            deadline = time.monotonic() + self.batch_wait_seconds
            while len(batch) < self.batch_size:
                remaining = deadline - time.monotonic()
                if remaining <= 0:
                    break
                try:
                    batch.append(await asyncio.wait_for(self.queue.get(), timeout=remaining))
                except asyncio.TimeoutError:
                    break
            await self._process(batch)

    async def _process(self, batch: list[InferenceJob]) -> None:
        active = [job for job in batch if not job.future.cancelled()]
        if not active:
            for _ in batch:
                self.queue.task_done()
            return
        try:
            results = await asyncio.to_thread(
                self.model.predict_batch,
                [job.image_bytes for job in active],
                top_k=self.top_k,
                max_image_pixels=self.max_image_pixels,
            )
            self.metrics.record_batch(len(active))
            for job, result in zip(active, results):
                if not job.future.done():
                    job.future.set_result(result)
        except Exception as exc:
            logger.exception("Inference batch failed")
            for job in active:
                if not job.future.done():
                    job.future.set_exception(exc)
        finally:
            for _ in batch:
                self.queue.task_done()
