---
name: Python publish builds
description: Python artifact builds in this workspace need to target the Replit-managed package environment rather than assume pip is importable.
---

Use `uv sync` with the checked-in lockfile for Python artifact publishing, targeting `.pythonlibs`. Keep sync inexact so it does not remove unrelated packages from the shared environment.

**Why:** A publish build failed because its Python executable had no `pip` module; the root lockfile also pins CPU-only PyTorch wheels, which a plain requirements install can miss.

**How to apply:** When changing Python artifact production build commands, check the root `pyproject.toml` and `uv.lock`, preserve the `.pythonlibs` runtime environment, and verify the sync command before asking the user to publish again.
