# PyTorch Inference API

This Replit workspace contains the FastAPI/PyTorch inference service and supporting demo artifacts. The API-only source release is self-contained in [`artifacts/api-server`](artifacts/api-server), including its own Python dependency lock, setup guide, tests, and MIT license.

To prepare a GitHub repository for the **API only**, publish the contents of `artifacts/api-server` as the repository root. Do not push this workspace root if you want to exclude the slide, film, mockup, and shared frontend projects.

The currently hosted demo is at <https://py-torch-inference-api.replit.app/demo>. Its availability is separate from the source repository; unpublishing the Replit deployment takes that hosted endpoint offline.
