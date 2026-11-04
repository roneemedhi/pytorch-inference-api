from __future__ import annotations

import asyncio
import base64
import binascii
import logging
import time
import uuid
from contextlib import asynccontextmanager
from typing import Any

from fastapi import Depends, FastAPI, HTTPException, Request, Response
from fastapi.responses import HTMLResponse, RedirectResponse
from pydantic import BaseModel, ConfigDict, Field
from redis.asyncio import Redis
from redis.exceptions import RedisError

from .auth import AuthenticatedClient, require_api_key
from .config import Settings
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
        description="Batched ResNet-18 image classification with Redis-backed tier limits.",
        lifespan=lifespan,
        docs_url="/docs",
        redoc_url=None,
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


DEMO_HTML = """<!doctype html>
<html lang="en"><head>
<meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="color-scheme" content="dark">
<title>Inference Lab · Demo</title>
<style>
:root{font-family:Inter,ui-sans-serif,system-ui,-apple-system,"Segoe UI",sans-serif;color:#ecf2fa;background:#0c1219}
*{box-sizing:border-box}body{margin:0;min-height:100vh;background:radial-gradient(ellipse at 12% 0,#23423f 0,transparent 34%),radial-gradient(ellipse at 96% 4%,#1c2d47 0,transparent 31%),#0c1219}
main{max-width:1160px;margin:auto;padding:32px 22px 60px}nav,.navlinks,.header,.row{display:flex;align-items:center;justify-content:space-between;gap:16px}
nav{margin-bottom:46px}.brand{font-size:12px;letter-spacing:.17em;font-weight:750;color:#b5c3d2}.navlinks{gap:20px;font-size:13px}
a{color:#84e4c6;text-decoration:none}.eyebrow{font-size:11px;color:#75e2c0;text-transform:uppercase;letter-spacing:.17em;font-weight:750}
h1{font-size:clamp(38px,6vw,64px);line-height:1.02;letter-spacing:-.055em;margin:12px 0 14px}.intro{color:#9babbc;font-size:15px;line-height:1.6;max-width:690px;margin:0}
.pill{display:inline-flex;align-items:center;gap:8px;background:#15332e;border:1px solid #28574c;border-radius:999px;padding:8px 12px;color:#90e8c9;font-size:11px;font-weight:700;letter-spacing:.08em;margin-top:18px}
.dot{width:7px;height:7px;border-radius:50%;background:#50d8ae;box-shadow:0 0 12px #50d8ae}
.layout{display:grid;grid-template-columns:minmax(280px,.9fr) minmax(360px,1.1fr);gap:18px;margin-top:30px}
.card{background:linear-gradient(145deg,rgba(27,39,51,.96),rgba(17,25,34,.98));border:1px solid #2b3948;border-radius:20px;padding:23px;box-shadow:0 20px 65px #0002}
h2{font-size:17px;letter-spacing:-.02em;margin:0}.hint{font-size:12px;color:#8292a4;margin:6px 0 0;line-height:1.5}.step{font:600 11px ui-monospace,monospace;color:#8ba0b4}
.drop{position:relative;display:grid;place-items:center;text-align:center;min-height:210px;border:1px dashed #45576a;border-radius:15px;background:#111a23;overflow:hidden;transition:.2s}
.drop:hover,.drop.drag{border-color:#62daba;background:#14251f}.drop input{position:absolute;inset:0;width:100%;height:100%;opacity:0;cursor:pointer}
.drop-content{padding:20px;pointer-events:none}.upload-icon{width:42px;height:42px;display:grid;place-items:center;border-radius:14px;background:#20342f;color:#8de8cc;font-size:22px;margin:0 auto 12px}
.drop strong{display:block;font-size:14px}.drop span{display:block;color:#8d9daf;font-size:12px;margin-top:7px}.preview{max-width:100%;max-height:210px;object-fit:contain;display:none;border-radius:10px}
.buttons{display:flex;gap:9px;margin-top:14px}.button{border:0;border-radius:10px;padding:11px 15px;background:#55d8b2;color:#09231d;font-size:13px;font-weight:750;cursor:pointer}.button.secondary{background:#243240;color:#d7e2ed;border:1px solid #354656}.button:disabled{opacity:.45;cursor:not-allowed}
.key-label{display:block;font-size:11px;color:#8799aa;margin:21px 0 8px}.key,pre{padding:12px;border:1px solid #304252;background:#111a23;border-radius:9px;color:#b8c8d7;font:12px ui-monospace,monospace;overflow-wrap:anywhere}
.key-note,.foot{color:#708397;font-size:11px;margin:8px 0 0;line-height:1.55}.empty{min-height:255px;display:grid;place-items:center;text-align:center;color:#718397;font-size:13px;line-height:1.6}
.result-top{display:flex;justify-content:space-between;gap:12px;padding-bottom:14px;border-bottom:1px solid #2a3846;font-size:12px}.timing,.score{color:#8edfc3;font:12px ui-monospace,monospace}
.prediction{padding:14px 0;border-bottom:1px solid #25323e}.pred-row{display:flex;justify-content:space-between;gap:14px;font-size:13px}.meter{height:5px;background:#2b3945;border-radius:8px;margin-top:10px;overflow:hidden}.meter span{height:100%;display:block;background:linear-gradient(90deg,#45cda5,#a6e7ce);border-radius:8px}
.message{margin-top:12px;font-size:12px;color:#89a0b2;min-height:18px}.error{color:#ff9892}.api-row{display:flex;justify-content:space-between;align-items:center;margin:18px 0 9px}.api-row h3{font-size:12px;margin:0;color:#b9c7d5}
pre{white-space:pre-wrap;line-height:1.6;color:#a6c7bd;margin:0;font-size:11px}.copy{border:0;background:transparent;color:#84e4c6;font-size:11px;cursor:pointer}
@media(max-width:820px){.layout{grid-template-columns:1fr}.nav{margin-bottom:32px}}@media(max-width:480px){main{padding:22px 13px 40px}.buttons{flex-direction:column}.button{width:100%}}
</style></head><body><main>
<nav><div class="brand">INFERENCE LAB</div><div class="navlinks"><a href="/metrics">Metrics</a><a href="/docs">API docs</a></div></nav>
<header><div class="eyebrow">Vision API · Playground</div><h1>Try image inference.</h1><p class="intro">Send an image through the ResNet-18 queue and inspect its top predictions. This sandbox uses a demo key and a process-local rate limit.</p><span class="pill"><span class="dot"></span>DEMO ENVIRONMENT</span></header>
<section class="layout">
<article class="card"><div class="header"><div><h2>Choose an image</h2><p class="hint">JPEG, PNG, or WebP · up to 5 MB</p></div><span class="step">01 / INPUT</span></div>
<label class="drop" id="drop"><input id="file" type="file" accept="image/jpeg,image/png,image/webp"><div class="drop-content" id="drop-content"><div class="upload-icon">↑</div><strong>Drop an image here or browse</strong><span>Image remains in your browser until you run inference</span></div><img class="preview" id="preview" alt="Selected image preview"></label>
<div class="buttons"><button class="button secondary" id="sample" type="button">Create a sample image</button><button class="button" id="run" type="button" disabled>Run inference</button></div>
<label class="key-label">Demo API key</label><div class="key" id="api-key">demo-starter-key</div><p class="key-note">Works only in development demo mode. Never use this key in production.</p></article>
<article class="card"><div class="header"><div><h2>Predictions</h2><p class="hint">Top ImageNet labels returned by the model</p></div><span class="step">02 / OUTPUT</span></div>
<div id="empty" class="empty">Choose an image, then run it through<br>the live inference queue.</div><div id="results" hidden></div><div id="message" class="message" aria-live="polite"></div>
<div class="api-row"><h3>Request preview</h3><button class="copy" id="copy" type="button">Copy cURL</button></div><pre id="curl">curl -X POST "$API_URL/v1/classify" \\
  -H "X-API-Key: demo-starter-key" \\
  -H "Content-Type: application/json" \\
  -d '{"image_base64":"&lt;base64 image data&gt;"}'</pre><p class="foot" id="limit">Loading demo API status…</p>
</article></section></main>
<script>
const demoKey="demo-starter-key",fileInput=document.getElementById("file"),drop=document.getElementById("drop"),preview=document.getElementById("preview"),runButton=document.getElementById("run"),empty=document.getElementById("empty"),results=document.getElementById("results"),message=document.getElementById("message");
let selectedFile=null,previewUrl=null;
function selectFile(file){if(!file)return;if(file.size>5*1024*1024){message.textContent="Please choose an image smaller than 5 MB.";message.className="message error";return}selectedFile=file;if(previewUrl)URL.revokeObjectURL(previewUrl);previewUrl=URL.createObjectURL(file);preview.src=previewUrl;preview.style.display="block";document.getElementById("drop-content").style.display="none";runButton.disabled=false;message.textContent=file.name+" · "+(file.size/1024).toFixed(0)+" KB";message.className="message"}
fileInput.addEventListener("change",event=>selectFile(event.target.files[0]));
for(const n of ["dragenter","dragover"])drop.addEventListener(n,event=>{event.preventDefault();drop.classList.add("drag")});
for(const n of ["dragleave","drop"])drop.addEventListener(n,event=>{event.preventDefault();drop.classList.remove("drag")});
drop.addEventListener("drop",event=>selectFile(event.dataTransfer.files[0]));
document.getElementById("sample").addEventListener("click",()=>{const c=document.createElement("canvas");c.width=512;c.height=512;const x=c.getContext("2d"),g=x.createLinearGradient(0,0,512,512);g.addColorStop(0,"#e5a755");g.addColorStop(.48,"#448c83");g.addColorStop(1,"#334869");x.fillStyle=g;x.fillRect(0,0,512,512);x.fillStyle="#f0d9ad";x.beginPath();x.arc(256,245,145,0,Math.PI*2);x.fill();x.fillStyle="#be6958";x.beginPath();x.arc(256,245,88,0,Math.PI*2);x.fill();x.fillStyle="#f1e2c5";x.font="700 34px sans-serif";x.textAlign="center";x.fillText("VISION LAB",256,455);c.toBlob(blob=>selectFile(new File([blob],"demo-sample.jpg",{type:"image/jpeg"})),"image/jpeg",.92)});
async function toBase64(file){const b=new Uint8Array(await file.arrayBuffer());let s="";for(let i=0;i<b.length;i+=32768)s+=String.fromCharCode(...b.subarray(i,i+32768));return btoa(s)}
function renderPredictions(data){results.replaceChildren();const top=document.createElement("div");top.className="result-top";const label=document.createElement("strong");label.textContent=data.model+" · "+data.device;const time=document.createElement("span");time.className="timing";time.textContent=data.processing_ms+" ms";top.append(label,time);results.append(top);for(const item of data.predictions){const row=document.createElement("div");row.className="prediction";const line=document.createElement("div");line.className="pred-row";const name=document.createElement("span");name.textContent=item.label;const score=document.createElement("span");score.className="score";score.textContent=(item.score*100).toFixed(1)+"%";line.append(name,score);const meter=document.createElement("div");meter.className="meter";const fill=document.createElement("span");fill.style.width=Math.max(2,item.score*100)+"%";meter.append(fill);row.append(line,meter);results.append(row)}empty.hidden=true;results.hidden=false}
runButton.addEventListener("click",async()=>{if(!selectedFile)return;runButton.disabled=true;runButton.textContent="Running…";message.textContent="Sending image to the batch queue…";message.className="message";try{const r=await fetch("/v1/classify",{method:"POST",headers:{"Content-Type":"application/json","X-API-Key":demoKey},body:JSON.stringify({image_base64:await toBase64(selectedFile)})}),d=await r.json();if(!r.ok)throw Error(d.detail||"Inference request failed");renderPredictions(d);message.textContent="Complete · "+(r.headers.get("X-RateLimit-Remaining")||"—")+" demo requests remaining";message.className="message"}catch(e){message.textContent=e.message;message.className="message error"}finally{runButton.disabled=false;runButton.textContent="Run inference"}});
document.getElementById("copy").addEventListener("click",async()=>{await navigator.clipboard.writeText('curl -X POST "$API_URL/v1/classify" -H "X-API-Key: '+demoKey+'" -H "Content-Type: application/json" -d \\'{"image_base64":"<base64>"}\\'');document.getElementById("copy").textContent="Copied"});
fetch("/demo/api/status").then(r=>r.json()).then(s=>{document.getElementById("limit").textContent="Tier: "+s.tier+" · "+s.limit+" requests / "+s.window_seconds+" seconds · "+s.rate_limiter+" limiter"}).catch(()=>{document.getElementById("limit").textContent="Demo API status unavailable"});
</script></body></html>"""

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
