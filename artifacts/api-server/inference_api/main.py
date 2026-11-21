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
                logger.warning("DEMO_MODE is enabled; using process-local demo rate limits.")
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

METRICS_HTML = """<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
  <meta name="color-scheme" content="dark">
  <title>Inference API · Metrics</title>
  <style>
    :root{font-family:Inter,ui-sans-serif,system-ui,-apple-system,BlinkMacSystemFont,"Segoe UI",sans-serif;color:#e8edf5;background:#10151d}
    *{box-sizing:border-box}body{margin:0;padding:40px 20px;background:radial-gradient(ellipse at 15% 0,#20334b 0,transparent 36%),#10151d}
    main{max-width:1100px;margin:auto}.top{display:flex;justify-content:space-between;gap:16px;align-items:center;margin-bottom:30px}
    .eyebrow{color:#6ee7c4;text-transform:uppercase;letter-spacing:.15em;font-size:11px;font-weight:700}
    h1{font-size:clamp(28px,4vw,42px);letter-spacing:-.04em;margin:8px 0}.sub{color:#8d9aab;margin:0}
    .status{border:1px solid #2c4750;background:#152c2b;color:#74e2bd;border-radius:999px;padding:8px 13px;font-size:12px}
    .grid{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:14px;margin-bottom:14px}
    .card{background:linear-gradient(145deg,#1a232e,#151c25);border:1px solid #293441;border-radius:15px;padding:20px;min-height:120px}
    .label{font-size:12px;color:#97a5b5}.value{font-size:30px;font-weight:650;letter-spacing:-.04em;margin-top:13px}.unit{font-size:13px;color:#97a5b5;font-weight:500;letter-spacing:0}
    .wide{grid-column:span 2}.section{font-size:13px;color:#bdc8d5;margin:4px 0 12px;font-weight:650}
    .kv{display:flex;justify-content:space-between;border-top:1px solid #283441;padding:11px 0;color:#9daaba;font-size:13px}.kv strong{color:#e8edf5;font-weight:550}
    .bar{height:7px;background:#27333f;border-radius:8px;overflow:hidden;margin-top:15px}.bar span{display:block;height:100%;width:0;background:#4bd6b2;transition:width .4s}
    footer{color:#6f7d8e;font-size:12px;margin-top:18px}.error{color:#ff8b89}
    @media(max-width:760px){body{padding:24px 14px}.grid{grid-template-columns:repeat(2,minmax(0,1fr))}.wide{grid-column:span 2}.top{align-items:flex-start;flex-direction:column}}
  </style>
</head>
<body><main>
  <header class="top"><div><div class="eyebrow">Runtime observability</div><h1>Inference metrics</h1><p class="sub">Live service health, batching, and resource usage.</p></div><div class="status" id="status">Connecting…</div></header>
  <section class="grid">
    <article class="card"><div class="label">Uptime</div><div class="value" id="uptime">—</div></article>
    <article class="card"><div class="label">Requests</div><div class="value" id="requests">—</div></article>
    <article class="card"><div class="label">Inferences</div><div class="value" id="inferences">—</div></article>
    <article class="card"><div class="label">Error rate</div><div class="value" id="errors">—</div></article>
    <article class="card"><div class="section">Execution time</div><div class="kv"><span>p50</span><strong id="p50">—</strong></div><div class="kv"><span>p95</span><strong id="p95">—</strong></div><div class="kv"><span>p99</span><strong id="p99">—</strong></div></article>
    <article class="card"><div class="section">Queue and batching</div><div class="kv"><span>Queue depth</span><strong id="queue">—</strong></div><div class="kv"><span>Average batch</span><strong id="batch">—</strong></div><div class="kv"><span>Completed batches</span><strong id="batches">—</strong></div></article>
    <article class="card wide"><div class="section">Process memory</div><div class="kv"><span>Resident memory</span><strong id="rss">—</strong></div><div class="kv"><span>System memory used</span><strong id="system">—</strong></div><div class="bar"><span id="memory-bar"></span></div></article>
    <article class="card wide"><div class="section">Inference engine</div><div class="kv"><span>Model</span><strong id="model">—</strong></div><div class="kv"><span>Device</span><strong id="device">—</strong></div><div class="kv"><span>Redis rate limiter</span><strong id="redis">—</strong></div></article>
  </section>
  <footer>Metrics refresh every 5 seconds. No API keys or request payloads are exposed.</footer>
</main>
<script>
const byId=id=>document.getElementById(id);
const fmtBytes=n=>{if(!Number.isFinite(n))return "—";const units=["B","KB","MB","GB"];let i=0;while(n>=1024&&i<units.length-1){n/=1024;i++}return n.toFixed(i?1:0)+" "+units[i]};
async function refresh(){try{const r=await fetch("./metrics/data",{cache:"no-store"});if(!r.ok)throw Error("metrics request failed");const d=await r.json();const healthy=d.model.ready&&(d.dependencies.redis_connected||d.dependencies.demo_mode);byId("status").textContent=healthy?(d.dependencies.demo_mode?"Demo ready":"Operational"):"Degraded";byId("status").className="status"+(healthy?"":" error");byId("uptime").textContent=d.uptime_seconds<60?Math.floor(d.uptime_seconds)+"s":Math.floor(d.uptime_seconds/60)+"m";byId("requests").textContent=d.requests_total.toLocaleString();byId("inferences").textContent=d.inferences_total.toLocaleString();byId("errors").textContent=(d.error_rate*100).toFixed(2)+"%";byId("p50").textContent=d.latency_ms.p50+" ms";byId("p95").textContent=d.latency_ms.p95+" ms";byId("p99").textContent=d.latency_ms.p99+" ms";byId("queue").textContent=d.queue.depth+" / "+d.queue.capacity;byId("batch").textContent=d.batching.average_batch_size;byId("batches").textContent=d.batching.batches_total.toLocaleString();byId("rss").textContent=fmtBytes(d.memory.process_rss_bytes);byId("system").textContent=fmtBytes(d.memory.system_used_bytes)+" / "+fmtBytes(d.memory.system_total_bytes);byId("memory-bar").style.width=d.memory.system_percent+"%";byId("model").textContent=d.model.ready?d.model.name:"Not loaded";byId("device").textContent=d.model.device||"—";byId("redis").textContent=d.dependencies.demo_mode&&!d.dependencies.redis_connected?"Demo · in-memory":d.dependencies.redis_connected?"Connected":"Unavailable";}catch(e){byId("status").textContent="Metrics unavailable";byId("status").className="status error"}}refresh();setInterval(refresh,5000);
</script></body></html>"""


app = create_app()
