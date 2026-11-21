# PyTorch Image Inference API

FastAPI image-classification API using pretrained ResNet-18 / ImageNet weights, an asynchronous bounded batching queue, Redis-backed limits for protected production, and process-local limits for the public demo.

## Standalone source release

This directory is self-contained and can be published as the root of an API-only repository. It includes its own `pyproject.toml`, `uv.lock`, tests, MIT license, and third-party notices.

For a free Hugging Face Gradio Space, the workspace-root [`app.py`](../../app.py) imports and mounts this FastAPI app, preserving its root API routes while hosting Gradio at `/gradio`. Root [`requirements.txt`](../../requirements.txt) pins the Space runtime, including CPU-only PyTorch, and the root README declares the Gradio SDK, Python, and Gradio versions. The root Dockerfile remains an optional deployment path for container-based hosts.

Requirements: Python 3.13 or newer, [uv](https://docs.astral.sh/uv/), and network access to download the pretrained model weights on first startup.

From this directory, install the locked dependencies and start the service in public demo mode:

```sh
uv sync --locked --all-groups
DEMO_MODE=true uv run --all-groups uvicorn inference_api.main:app --host 0.0.0.0 --port 8000
```

Then open <http://localhost:8000/demo> or check <http://localhost:8000/health/ready>. The first model load downloads pretrained ResNet-18 weights; allow outbound access and enough disk and memory for PyTorch and the weights. The lock selects CPU-only PyTorch wheels on Linux. For CUDA deployments, configure the matching PyTorch CUDA package index for your hardware and regenerate the lockfile. CUDA is selected if the installed PyTorch build and hardware support it; otherwise inference uses CPU.

Run tests from this directory:

```sh
uv run --all-groups python -m pytest -q
```

## Run in the full Replit workspace

The full Replit workspace continues to use the root Python lockfile. If you need to sync dependencies manually, run this from the workspace root; it targets the shared Replit package environment and leaves unrelated packages intact:

```sh
UV_PROJECT_ENVIRONMENT=.pythonlibs uv sync --locked --inexact
```

The configured API workflow starts the service with `DEMO_MODE=true` and binds to `0.0.0.0:$PORT`. The standalone API folder’s lockfile is for a GitHub clone, not the Replit workflow.

The API exposes routes at the root:

- `GET /health/live` — process liveness; does not require Redis or model weights.
- `GET /health/ready` — readiness; returns HTTP 503 until the model and the configured rate-limit mode are ready.
- `POST /v1/classify` — protected image inference. Send JSON `{ "image_base64": "<base64>" }` with `X-API-Key`.
- `GET /demo` — interactive playground for live inference, concurrent bursts, API scenarios, tier limits, and metrics; enabled in the development workflow and the public demo release.
- `GET /demo/api/status` — demo-only endpoint describing the dummy key and demo limit.
- `GET /demo/api/fixtures` and `POST /demo/api/simulate` — demo-only sample tiers, scripted API responses, and sample traffic data. Simulations never call inference or change live counters.
- `GET /metrics` — public metrics dashboard.
- `GET /metrics/data` — public metrics JSON used by the dashboard.
- `GET /docs` — OpenAPI docs.

CPU is selected by default; CUDA is used automatically when it is available.

## Interactive demo

Set `DEMO_MODE=true` to enable the public demo. Open `/demo` to run real ResNet-18 classifications, send concurrent batches, inspect live health and metrics, and explore clearly labeled scripted outcomes for invalid keys, tier limits, queue pressure, and dependency failures. The demo key is `demo-starter-key`; it is intentionally public and only accepted in demo mode. Demo requests use a process-local sliding window, so counters reset when the service restarts and are not shared between autoscale instances. Fixture responses and seeded traffic history are illustrative only. Anyone who can reach the public app can use the demo key and consume inference capacity.

This public release is a demo, not a protected paid API. For a protected production release, set `DEMO_MODE=false` and configure the secrets below; without them, inference remains fail-closed.

The standalone API and root workspace locks both pin Pillow 13.0.0 and pytest 9.2.0. The API tests use Starlette's supported `httpx2` client and run without deprecation warnings. No deployment was published as part of these repository changes.

## Secrets for protected production

These are not required for the current public demo. Configure them in your host’s secret manager (in Replit, **Tools → Secrets**) before switching to protected production:

- `REDIS_URL` — private Redis connection URL. Use TLS (`rediss://`) when the Redis provider requires it.
- `API_KEYS_JSON` — JSON object mapping long, randomly generated API keys to `starter`, `pro`, or `enterprise`. Example structure: `{"<random-key>":"starter"}`. Do not commit real keys.

Outside demo mode, the service never falls back to in-memory rate limits. If Redis is missing or unavailable, protected requests fail closed with HTTP 503. The process can still start so liveness and the public dashboard remain available; readiness will report `not_ready`.

## Limits and batching

Default rolling one-minute tiers are 60, 600, and 6,000 requests. Override with `RATE_LIMIT_STARTER`, `RATE_LIMIT_PRO`, or `RATE_LIMIT_ENTERPRISE`; `RATE_WINDOW_SECONDS` controls the window. Redis Lua runs the sliding-window check atomically across API workers.

Queue defaults: capacity 128, max batch 8, batch collection wait 12 ms, inference timeout 30 seconds. Configure with `INFERENCE_QUEUE_CAPACITY`, `INFERENCE_BATCH_SIZE`, `INFERENCE_BATCH_WAIT_MS`, and `INFERENCE_TIMEOUT_SECONDS`. Queue overflow returns HTTP 429. Images are limited to 5 MiB and 20 million pixels by default; adjust `MAX_IMAGE_BYTES` and `MAX_IMAGE_PIXELS` as needed.

Metrics keep bounded in-process latency samples and expose aggregate counters, percentiles, queue depth, batching statistics, and process/system memory. They do not expose keys, user payloads, or request headers. For multi-process or multi-instance production deployments, export metrics to a centralized monitoring system rather than relying on per-process counters.

Example inference request (replace `sample.jpg` with an image you own or are licensed to use):

```sh
IMAGE_B64="$(base64 -w 0 sample.jpg)"
curl -X POST http://localhost:8000/v1/classify \
  -H 'Content-Type: application/json' \
  -H "X-API-Key: $INFERENCE_API_KEY" \
  -d "{\"image_base64\":\"$IMAGE_B64\"}"
```
