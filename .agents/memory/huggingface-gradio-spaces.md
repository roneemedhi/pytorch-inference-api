---
name: Hugging Face Gradio Spaces
description: Dependency compatibility and CPU-only PyTorch packaging for this project's Gradio Space.
---

Choose a Gradio release whose Starlette requirement overlaps the FastAPI version selected for the API. Avoid adding the PyTorch CPU wheel repository as a broad extra package index when it can influence resolution of unrelated packages; pin the CPU wheel artifacts directly or keep the source-specific resolution isolated.

**Why:** Older Gradio releases can cap Starlette below the major version required by the project's newer FastAPI lock. A global extra index also caused a package resolver to select an outdated unrelated certificate bundle.

**How to apply:** Check Gradio's package metadata against the API's locked FastAPI/Starlette versions before pinning a Space SDK. Verify a clean requirements install plan on Python 3.13 and Linux x86_64, with explicit CPU wheels.
