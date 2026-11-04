# PyTorch Image Inference API

FastAPI image-classification API using pretrained ResNet-18 / ImageNet weights, an asynchronous bounded batching queue, Redis-backed limits for protected production, and process-local limits for the public demo.

## Run on Replit

The API listens on the managed `PORT` and exposes routes at the root:

- `GET /health/live` — process liveness; does not require Redis or model weights.
- `GET /health/ready` — readiness; returns HTTP 503 until the model and the configured rate-limit mode are ready.
- `POST /v1/classify` — protected image inference. Send JSON `{ "image_base64": "<base64>" }` with `X-API-Key`.
- `GET /demo` — interactive playground for live inference, concurrent bursts, API scenarios, tier limits, and metrics; enabled in the development workflow and the public demo release.
- `GET /demo/api/status` — demo-only endpoint describing the dummy key and demo limit.
- `GET /demo/api/fixtures` and `POST /demo/api/simulate` — demo-only sample tiers, scripted API responses, and sample traffic data. Simulations never call inference or change live counters.
- `GET /metrics` — public metrics dashboard.
- `GET /metrics/data` — public metrics JSON used by the dashboard.
- `GET /docs` — OpenAPI docs.

The first start downloads the pretrained ResNet-18 weights from the PyTorch model host. Allow outbound access and enough disk and memory for PyTorch and the model weights. CPU is selected by default; CUDA is used automatically when it is available.

## Interactive demo

The Replit development workflow and the current public demo release enable `DEMO_MODE=true`. Open `/demo` to run real ResNet-18 classifications, send concurrent batches, inspect live health and metrics, and explore clearly labeled scripted outcomes for invalid keys, tier limits, queue pressure, and dependency failures. The demo key is `demo-starter-key`; it is intentionally public and only accepted in demo mode. Demo requests use a process-local sliding window, so counters reset when the service restarts and are not shared between autoscale instances. Fixture responses and seeded traffic history are illustrative only. Anyone who can reach the public app can use the demo key and consume inference capacity.

This public release is a demo, not a protected paid API. For a protected production release, set `DEMO_MODE=false` and configure the secrets below; without them, inference remains fail-closed.

## Secrets for protected production

These are not required for the current public demo. Add them in **Tools → Secrets** before switching to protected production:

- `REDIS_URL` — private Redis connection URL. Use TLS (`rediss://`) when the Redis provider requires it.
- `API_KEYS_JSON` — JSON object mapping long, randomly generated API keys to `starter`, `pro`, or `enterprise`. Example structure: `{"<random-key>":"starter"}`. Do not commit real keys.

Outside demo mode, the service never falls back to in-memory rate limits. If Redis is missing or unavailable, protected requests fail closed with HTTP 503. The process can still start so liveness and the public dashboard remain available; readiness will report `not_ready`.

## Limits and batching

Default rolling one-minute tiers are 60, 600, and 6,000 requests. Override with `RATE_LIMIT_STARTER`, `RATE_LIMIT_PRO`, or `RATE_LIMIT_ENTERPRISE`; `RATE_WINDOW_SECONDS` controls the window. Redis Lua runs the sliding-window check atomically across API workers.

Queue defaults: capacity 128, max batch 8, batch collection wait 12 ms, inference timeout 30 seconds. Configure with `INFERENCE_QUEUE_CAPACITY`, `INFERENCE_BATCH_SIZE`, `INFERENCE_BATCH_WAIT_MS`, and `INFERENCE_TIMEOUT_SECONDS`. Queue overflow returns HTTP 429. Images are limited to 5 MiB and 20 million pixels by default; adjust `MAX_IMAGE_BYTES` and `MAX_IMAGE_PIXELS` as needed.

Metrics keep bounded in-process latency samples and expose aggregate counters, percentiles, queue depth, batching statistics, and process/system memory. They do not expose keys, user payloads, or request headers. For multi-process or multi-instance production deployments, export metrics to a centralized monitoring system rather than relying on per-process counters.

## Local development and tests

From the repository root, sync the checked-in Python lockfile into the shared Replit package environment, then run:

```sh
UV_PROJECT_ENVIRONMENT=.pythonlibs uv sync --locked --inexact
uvicorn inference_api.main:app --app-dir artifacts/api-server --host 0.0.0.0 --port 8000
```

For the interactive development playground, set `DEMO_MODE=true`; the Replit development workflow already does this. Without demo mode, `/health/ready` remains not ready and inference calls fail closed until both production secrets are configured.

Run focused tests:

```sh
PYTHONPATH=artifacts/api-server pytest artifacts/api-server/tests
```

Example inference request:

```sh
IMAGE_B64="$(base64 -w 0 sample.jpg)"
curl -X POST http://localhost:8000/v1/classify \
  -H 'Content-Type: application/json' \
  -H "X-API-Key: $INFERENCE_API_KEY" \
  -d "{\"image_base64\":\"$IMAGE_B64\"}"
```
