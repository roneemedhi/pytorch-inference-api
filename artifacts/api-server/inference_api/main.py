from __future__ import annotations

import asyncio
import base64
import binascii
import logging
import time
import uuid
from contextlib import asynccontextmanager
from pathlib import Path
from typing import Any

from fastapi import Depends, FastAPI, HTTPException, Request, Response
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import HTMLResponse, RedirectResponse
from pydantic import BaseModel, ConfigDict, Field
from redis.asyncio import Redis
from redis.exceptions import RedisError

from .auth import AuthenticatedClient, require_api_key
from .config import Settings
from .demo_fixtures import build_demo_fixtures, find_demo_scenario
from .metrics import Metrics
from .model import ImageClassifier
from .queue import InferenceQueue

logging.basicConfig(
    level=logging.INFO,
    format="%(asctime)s %(levelname)s %(name)s %(message)s",
)
logger = logging.getLogger("inference_api")


class ClassificationRequest(BaseModel):
    model_config = ConfigDict(extra="forbid")
    image_base64: str = Field(min_length=16, description="Base64-encoded JPEG, PNG, or WebP image.")


class ClassificationResponse(BaseModel):
    model: str
    device: str
    predictions: list[dict[str, Any]]
    processing_ms: float


class DemoSimulationRequest(BaseModel):
    model_config = ConfigDict(extra="forbid")
    scenario_id: str = Field(min_length=1, max_length=64)


def create_app() -> FastAPI:
    @asynccontextmanager
    async def lifespan(app: FastAPI):
        settings = Settings.from_env()
        metrics = Metrics()
        model = ImageClassifier()
        app.state.settings = settings
        app.state.metrics = metrics
        app.state.model = model
        app.state.redis = None
        app.state.inference_queue = None
        app.state.demo_rate_limits = {}
        app.state.demo_rate_lock = asyncio.Lock()
        app.state.redis_ready = False
        app.state.model_error = None
        app.state.redis_error = None

        if settings.redis_url:
            redis = Redis.from_url(settings.redis_url, decode_responses=True, socket_connect_timeout=3, socket_timeout=3)
            try:
                await redis.ping()
                app.state.redis = redis
                app.state.redis_ready = True
                logger.info("Redis rate-limit storage connected.")
            except RedisError as exc:
                app.state.redis_error = type(exc).__name__
                logger.error("Redis is unavailable; protected inference will fail closed.")
                await redis.aclose()
        else:
            if settings.demo_mode:
                logger.info("DEMO_MODE is enabled; using process-local demo rate limits.")
            else:
                logger.error("REDIS_URL is not configured; protected inference will fail closed.")

        try:
            await asyncio.to_thread(model.load)
            queue = InferenceQueue(
                model=model,
                metrics=metrics,
                capacity=settings.queue_capacity,
                batch_size=settings.batch_size,
                batch_wait_ms=settings.batch_wait_ms,
                request_timeout_seconds=settings.request_timeout_seconds,
                top_k=settings.top_k,
                max_image_pixels=settings.max_image_pixels,
            )
            app.state.inference_queue = queue
            await queue.start()
        except Exception as exc:
            app.state.model_error = type(exc).__name__
            logger.exception("Model initialization failed; readiness will remain false.")
        yield
        queue = app.state.inference_queue
        if queue is not None:
            await queue.stop()
        redis = app.state.redis
        if redis is not None:
            await redis.aclose()

    app = FastAPI(
        title="PyTorch Image Inference API",
        version="1.0.0",
        description="Batched ResNet-18 image classification with Redis-backed production limits and process-local public demo limits.",
        lifespan=lifespan,
        docs_url="/docs",
        redoc_url=None,
    )
    app.add_middleware(
        CORSMiddleware,
        allow_origins=["*"],
        allow_credentials=False,
        allow_methods=["GET", "POST", "OPTIONS"],
        allow_headers=["Accept", "Content-Type", "X-API-Key"],
        expose_headers=[
            "Retry-After",
            "X-RateLimit-Limit",
            "X-RateLimit-Remaining",
            "X-RateLimit-Tier",
            "X-Request-ID",
        ],
    )

    @app.middleware("http")
    async def request_observability(request: Request, call_next):
        request_id = request.headers.get("x-request-id") or str(uuid.uuid4())
        request.state.request_id = request_id
        started = time.perf_counter()
        failed = False
        try:
            response = await call_next(request)
            failed = response.status_code >= 400
            rate_limit = getattr(request.state, "rate_limit", None)
            if rate_limit:
                response.headers["X-RateLimit-Limit"] = str(rate_limit["limit"])
                response.headers["X-RateLimit-Remaining"] = str(rate_limit["remaining"])
                response.headers["X-RateLimit-Tier"] = rate_limit["tier"]
            response.headers["X-Request-ID"] = request_id
            if request.url.path.startswith(("/demo", "/metrics")):
                response.headers["Content-Security-Policy"] = (
                    "default-src 'self'; base-uri 'self'; frame-ancestors 'none'; "
                    "form-action 'self'; object-src 'none'; script-src 'self'; "
                    "style-src 'self'; img-src 'self' data: blob:; font-src 'self' data:; "
                    "connect-src 'self'; media-src 'self'; manifest-src 'self'"
                )
                response.headers["X-Content-Type-Options"] = "nosniff"
                response.headers["Referrer-Policy"] = "strict-origin-when-cross-origin"
            return response
        except Exception:
            failed = True
            raise
        finally:
            metrics = getattr(request.app.state, "metrics", None)
            if metrics is not None and request.url.path not in {"/metrics", "/metrics/data"}:
                metrics.record_request((time.perf_counter() - started) * 1_000, error=failed)

    @app.get("/", include_in_schema=False)
    async def home(request: Request) -> RedirectResponse:
        destination = "/demo" if request.app.state.settings.demo_mode else "/metrics"
        return RedirectResponse(url=destination, status_code=307)

    @app.get("/favicon.ico", include_in_schema=False)
    async def favicon() -> Response:
        return Response(status_code=204)

    @app.get("/health/live", tags=["health"])
    async def live() -> dict[str, str]:
        return {"status": "alive"}

    @app.get("/health/ready", tags=["health"])
    async def ready(request: Request, response: Response) -> dict[str, Any]:
        model: ImageClassifier = request.app.state.model
        redis_ready = request.app.state.redis_ready
        settings: Settings = request.app.state.settings
        auth_ready = bool(settings.api_keys) or settings.demo_mode
        rate_limit_ready = redis_ready or settings.demo_mode
        ready_state = model.ready and rate_limit_ready and auth_ready
        if not ready_state:
            response.status_code = 503
        return {
            "status": "ready" if ready_state else "not_ready",
            "model_loaded": model.ready,
            "redis_connected": redis_ready,
            "api_keys_configured": bool(settings.api_keys),
            "demo_mode": settings.demo_mode,
        }

    @app.get("/demo", response_class=HTMLResponse, include_in_schema=False)
    async def demo_page(request: Request) -> str:
        if not request.app.state.settings.demo_mode:
            raise HTTPException(status_code=404, detail="Demo mode is disabled.")
        return DEMO_HTML

    @app.get("/demo/{asset}", include_in_schema=False)
    async def demo_asset(asset: str) -> Response:
        assets = {"demo.css": ("demo.css", "text/css"), "demo.js": ("demo.js", "text/javascript"), "theme.js": ("theme.js", "text/javascript")}
        if asset not in assets:
            raise HTTPException(status_code=404, detail="Not found.")
        name, media = assets[asset]
        return Response(content=Path(__file__).with_name(name).read_text(encoding="utf-8"), media_type=media)

    @app.get("/metrics/{asset}", include_in_schema=False)
    async def metrics_asset(asset: str) -> Response:
        assets = {"metrics.css": ("metrics.css", "text/css"), "metrics.js": ("metrics.js", "text/javascript")}
        if asset not in assets:
            raise HTTPException(status_code=404, detail="Not found.")
        name, media = assets[asset]
        return Response(content=Path(__file__).with_name(name).read_text(encoding="utf-8"), media_type=media)

    @app.get("/demo/api/status", tags=["demo"], include_in_schema=False)
    async def demo_status(request: Request) -> dict[str, Any]:
        settings: Settings = request.app.state.settings
        if not settings.demo_mode:
            raise HTTPException(status_code=404, detail="Demo mode is disabled.")
        return {
            "mode": "demo",
            "endpoint": "/v1/classify",
            "api_key": "demo-starter-key",
            "tier": "starter",
            "limit": settings.tier_limits["starter"],
            "window_seconds": settings.rate_window_seconds,
            "rate_limiter": "redis" if request.app.state.redis_ready else "in-memory demo",
        }

    @app.get("/demo/api/fixtures", tags=["demo"], include_in_schema=False)
    async def demo_fixtures(request: Request) -> dict[str, Any]:
        settings: Settings = request.app.state.settings
        if not settings.demo_mode:
            raise HTTPException(status_code=404, detail="Demo mode is disabled.")
        return build_demo_fixtures(settings)

    @app.post("/demo/api/simulate", tags=["demo"], include_in_schema=False)
    async def simulate_demo_scenario(
        payload: DemoSimulationRequest,
        request: Request,
    ) -> dict[str, Any]:
        settings: Settings = request.app.state.settings
        if not settings.demo_mode:
            raise HTTPException(status_code=404, detail="Demo mode is disabled.")
        result = find_demo_scenario(settings, payload.scenario_id)
        if result is None:
            raise HTTPException(status_code=404, detail="Unknown demo scenario.")
        return result

    @app.get("/metrics/data", tags=["metrics"])
    async def metrics_data(request: Request) -> dict[str, Any]:
        queue = request.app.state.inference_queue
        snapshot = request.app.state.metrics.snapshot(
            queue_depth=queue.queue.qsize() if queue else 0,
            queue_capacity=queue.capacity if queue else request.app.state.settings.queue_capacity,
            model=request.app.state.model,
        )
        snapshot["dependencies"] = {
            "redis_connected": request.app.state.redis_ready,
            "model_error": request.app.state.model_error,
            "redis_error": request.app.state.redis_error,
            "demo_mode": request.app.state.settings.demo_mode,
        }
        return snapshot

    @app.get("/metrics", response_class=HTMLResponse, tags=["metrics"])
    async def metrics_dashboard() -> str:
        return METRICS_HTML

    @app.post("/v1/classify", response_model=ClassificationResponse, tags=["inference"])
    async def classify(
        payload: ClassificationRequest,
        request: Request,
        client: AuthenticatedClient = Depends(require_api_key),
    ) -> ClassificationResponse:
        settings: Settings = request.app.state.settings
        encoded = payload.image_base64
        if len(encoded) > ((settings.max_image_bytes + 2) // 3) * 4 + 4_096:
            raise HTTPException(status_code=413, detail="Encoded image exceeds the configured size limit.")
        try:
            image_bytes = base64.b64decode(encoded, validate=True)
        except (binascii.Error, ValueError) as exc:
            raise HTTPException(status_code=400, detail="image_base64 must be valid base64.") from exc
        if not image_bytes or len(image_bytes) > settings.max_image_bytes:
            raise HTTPException(status_code=413, detail="Image is empty or exceeds the configured size limit.")
        try:
            from PIL import Image
            import io

            with Image.open(io.BytesIO(image_bytes)) as image:
                if image.format not in {"JPEG", "PNG", "WEBP"}:
                    raise HTTPException(status_code=415, detail="Supported image formats are JPEG, PNG, and WebP.")
                if image.width * image.height > settings.max_image_pixels:
                    raise HTTPException(status_code=413, detail="Image dimensions exceed the configured pixel limit.")
                image.verify()
        except HTTPException:
            raise
        except Exception as exc:
            raise HTTPException(status_code=400, detail="Image could not be decoded.") from exc
        inference_queue: InferenceQueue | None = request.app.state.inference_queue
        if inference_queue is None:
            raise HTTPException(status_code=503, detail="Inference model is not ready.")
        started = time.perf_counter()
        try:
            predictions = await inference_queue.submit(image_bytes)
        except asyncio.QueueFull as exc:
            raise HTTPException(status_code=429, detail="Inference queue is full; retry shortly.") from exc
        except asyncio.TimeoutError as exc:
            raise HTTPException(status_code=504, detail="Inference request timed out.") from exc
        except RuntimeError as exc:
            raise HTTPException(status_code=503, detail="Inference service is unavailable.") from exc
        except Exception as exc:
            raise HTTPException(status_code=500, detail="Inference failed.") from exc
        return ClassificationResponse(
            model="resnet18-imagenet1k-v1",
            device=request.app.state.model.device_name,
            predictions=predictions,
            processing_ms=round((time.perf_counter() - started) * 1_000, 2),
        )

    return app


DEMO_HTML = Path(__file__).with_name("demo.html").read_text(encoding="utf-8")

METRICS_HTML = Path(__file__).with_name("metrics.html").read_text(encoding="utf-8")


app = create_app()
