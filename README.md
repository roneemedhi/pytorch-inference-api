# PyTorch Inference API

A low-latency machine learning inference service built with **PyTorch** and **FastAPI**, engineered for predictable tail latency, dynamic batching, and production readiness.

## Key Highlights
* **Low-Latency Inference:** Runs optimized PyTorch models in `inference_mode()` with minimal runtime overhead.
* **Dynamic Batching:** Groups concurrent requests within a configurable latency window to boost throughput.
* **Production-Ready API:** Typed request/response validation, `/health` readiness probes, and structured latency telemetry (`p50` / `p95` / `p99`).

## Repository Layout
* `artifacts/api-server` — Core inference service and API endpoints
* `artifacts/inference-lab-overview` — System architecture presentation
* `artifacts/inference-lab-film` — Pipeline animation assets

## Quick Example

```bash
curl -X POST http://localhost:8000/v1/predict \
  -H "Content-Type: application/json" \
  -d '{"inputs": [[0.42, -1.18, 0.91, 0.05]]}'
```

---
Built by **Ronee Medhi** · [productbyronee.me](https://productbyronee.me)
