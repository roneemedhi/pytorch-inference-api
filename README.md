---
sdk: docker
app_port: 7860
---

# PyTorch Inference API

This repository contains the FastAPI/PyTorch image-inference service and its demo, film, and overview artifacts. The API service is self-contained in [`artifacts/api-server`](artifacts/api-server), including a locked Python environment, tests, setup guide, and API MIT license.

## Deploy as a Hugging Face Space

Create a Space using the **Docker** SDK and push this repository. The root [`Dockerfile`](Dockerfile) installs only the API package and starts it on `0.0.0.0:7860`, the port declared in this Space metadata. The public demo starts without credentials; ResNet-18 weights are downloaded at startup, so the Space needs outbound network access and enough memory and disk.

The standalone API setup, protected-production configuration, limits, routes, and tests are documented in [`artifacts/api-server/README.md`](artifacts/api-server/README.md). The browser playground uses same-origin API routes; if a static hosting environment does not provide the API, it automatically runs its local simulation.

The frontend is independently installable and deployable: see [`artifacts/inference-lab-overview/README.md`](artifacts/inference-lab-overview/README.md) for local commands, Cloudflare Pages settings, and the GitHub Pages workflow.

The currently hosted Replit demo at <https://py-torch-inference-api.replit.app/demo> is separate from this repository. Unpublishing the Replit deployment takes that hosted endpoint offline.
