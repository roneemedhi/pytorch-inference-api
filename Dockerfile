FROM python:3.13-slim

COPY --from=ghcr.io/astral-sh/uv:0.13.4 /uv /uvx /bin/

ENV PYTHONDONTWRITEBYTECODE=1 \
    PYTHONUNBUFFERED=1 \
    UV_COMPILE_BYTECODE=1 \
    UV_LINK_MODE=copy \
    UV_PROJECT_ENVIRONMENT=/opt/venv \
    DEMO_MODE=true \
    PORT=7860

WORKDIR /app

COPY artifacts/api-server/pyproject.toml artifacts/api-server/uv.lock ./
COPY artifacts/api-server/inference_api ./inference_api

RUN uv sync --locked --no-dev --no-install-project

EXPOSE 7860

CMD ["uv", "run", "--no-sync", "uvicorn", "inference_api.main:app", "--host", "0.0.0.0", "--port", "7860"]
