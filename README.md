# PyTorch Inference

A FastAPI and PyTorch image-classification service with bounded asynchronous batching, API-key tiers, Redis-backed production rate limits, health checks, and a metrics dashboard. The repository also includes an interactive demo, a technical overview, and an animation.

The currently hosted demo is at <https://py-torch-inference-api.replit.app/demo>. It is a public demo endpoint, not a guaranteed free or always-on API. If it is unpublished, clone and run the project locally.

## What’s included

- `artifacts/api-server` — FastAPI service, ResNet-18 inference, batching queue, demo, and tests.
- `artifacts/inference-lab-overview` — technical overview and standalone interactive playground.
- `artifacts/inference-lab-film` — animation project.
- `lib` and `scripts` — shared TypeScript workspace packages and utilities.

## Run the API locally

Requirements: Python 3.13 or newer, [uv](https://docs.astral.sh/uv/), and network access to download the pretrained model on first startup.

From the repository root:

```sh
uv sync --locked
DEMO_MODE=true uv run uvicorn inference_api.main:app \
  --app-dir artifacts/api-server \
  --host 0.0.0.0 \
  --port 8000
```

Then open <http://localhost:8000/demo> or check <http://localhost:8000/health/ready>. The first model load downloads the pretrained ResNet-18 weights. CUDA is selected when available; otherwise inference uses CPU.

The demo accepts the intentionally public key `demo-starter-key` for live image classifications. Demo limits are in-process and reset on restart; simulated scenarios do not invoke the model. A public demo key is not suitable for a protected service.

## Run tests

```sh
uv run pytest artifacts/api-server/tests
```

## Protected production configuration

Protected mode requires a reachable Redis instance and server-side credentials. Set `DEMO_MODE=false`, `REDIS_URL`, and `API_KEYS_JSON` in your hosting provider’s secret manager. `API_KEYS_JSON` maps private, randomly generated API keys to `starter`, `pro`, or `enterprise` tiers. Never commit real keys or `.env` files. Protected inference fails closed when Redis or the key configuration is unavailable.

The current metrics and queue state are process-local. Production deployments with multiple workers or instances need shared telemetry and capacity planning. See [`artifacts/api-server/README.md`](artifacts/api-server/README.md) for endpoint and configuration details.

## Optional web projects

These projects use the root pnpm workspace and lockfile:

```sh
pnpm install --frozen-lockfile
pnpm --filter @workspace/inference-lab-overview run dev
pnpm --filter @workspace/inference-lab-film run dev
```

## License and release scope

Original project code is available under the MIT License in [`LICENSE`](LICENSE). Third-party dependencies and media are not relicensed by it; see [`THIRD_PARTY_NOTICES.md`](THIRD_PARTY_NOTICES.md). The public demo key is documented in the API guide; no private credentials, installed runtimes, or user-study datasets are included.
