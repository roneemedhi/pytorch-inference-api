---
title: PyTorch Inference API
emoji: 🧪
colorFrom: blue
colorTo: green
sdk: gradio
sdk_version: 6.32.0
python_version: 3.13
app_file: app.py
suggested_hardware: cpu-basic
---

# PyTorch Inference API

This repository contains the FastAPI/PyTorch image-inference service and its demo, film, and overview artifacts. The API service is self-contained in [`artifacts/api-server`](artifacts/api-server), including a locked Python environment, tests, setup guide, and API MIT license.

## Deploy as a free Gradio Space

Create a Space using the **Gradio** SDK and select **CPU Basic** hardware. The Space metadata pins Gradio 6.32.0 and Python 3.13. Root [`app.py`](app.py) imports the existing FastAPI app from [`artifacts/api-server`](artifacts/api-server), mounts a small Gradio host at `/gradio`, disables Gradio telemetry, and starts Uvicorn on `0.0.0.0:7860`. Existing FastAPI routes stay at the root, including `/demo`, `/v1/classify`, `/health/ready`, `/metrics`, and `/docs`.

Root [`requirements.txt`](requirements.txt) is a fully pinned Python 3.13 deployment lock, including CPU-only PyTorch and torchvision wheels. [`requirements.in`](requirements.in) records the direct dependencies used to regenerate it. The public demo starts without credentials; ResNet-18 weights are downloaded at startup, so the Space needs outbound network access and enough memory and disk. The root Dockerfile remains available for hosts that require a container, but the Hugging Face Space uses the Gradio SDK.

The standalone API setup, protected-production configuration, limits, routes, and tests are documented in [`artifacts/api-server/README.md`](artifacts/api-server/README.md). The browser playground uses same-origin API routes; if a static hosting environment does not provide the API, it automatically runs its local simulation.

The frontend is independently installable and deployable: see [`artifacts/inference-lab-overview/README.md`](artifacts/inference-lab-overview/README.md) for local commands, Cloudflare Pages settings, and the GitHub Pages workflow.

The currently hosted Replit demo at <https://py-torch-inference-api.replit.app/demo> is separate from this repository. Unpublishing the Replit deployment takes that hosted endpoint offline.
