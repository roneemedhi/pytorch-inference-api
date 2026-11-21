from __future__ import annotations

import os
import sys
from pathlib import Path

# This service does not need Gradio telemetry.
os.environ.setdefault("GRADIO_ANALYTICS_ENABLED", "False")

import gradio as gr
import uvicorn


REPOSITORY_ROOT = Path(__file__).resolve().parent
API_SOURCE = REPOSITORY_ROOT / "artifacts" / "api-server"
if not API_SOURCE.is_dir():
    raise RuntimeError(f"FastAPI source directory is missing: {API_SOURCE}")

sys.path.insert(0, str(API_SOURCE))

# Keep a newly created Space usable as a public demo without requiring secrets.
# A deployment can still explicitly set DEMO_MODE=false for protected service use.
os.environ.setdefault("DEMO_MODE", "true")

from inference_api.main import app as fastapi_app  # noqa: E402


with gr.Blocks(title="PyTorch Inference API", analytics_enabled=False) as demo:
    gr.Markdown(
        """
        # PyTorch Inference API

        This Gradio Space hosts the existing FastAPI service.

        - [Open the interactive image playground](/demo)
        - [Check readiness](/health/ready)
        - [View API documentation](/docs)
        - [Open the Gradio host page](/gradio)
        """
    )


# Keep the API's existing routes at the Space root; Gradio is isolated at /gradio.
app = gr.mount_gradio_app(
    fastapi_app,
    demo,
    path="/gradio",
    show_error=False,
)


def main() -> None:
    port = int(os.environ.get("PORT", "7860"))
    if not 1 <= port <= 65_535:
        raise RuntimeError("PORT must be between 1 and 65535.")

    uvicorn.run(
        app,
        host="0.0.0.0",
        port=port,
        log_level=os.environ.get("LOG_LEVEL", "info"),
    )


if __name__ == "__main__":
    main()
