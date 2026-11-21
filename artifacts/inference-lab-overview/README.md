# PyTorch Inference — Frontend

This is a standalone static React/Vite frontend. It can be cloned and built without Replit or the Python API. When no same-origin API is available, `/demo` automatically uses its browser simulation for image uploads, sample-image generation, concurrent bursts, scenarios, and metrics.

## Local development

Requirements: Node.js 22 or newer and npm.

```sh
npm ci --ignore-scripts
npm run dev
```

Other checks:

```sh
npm run typecheck
npm run build
npm run validate-slides
```

The production output is `dist/public/`. `BASE_PATH` defaults to `/`; set it to a trailing-slash path such as `/my-repository/` for GitHub project Pages.

## Cloudflare Pages

Use the repository's `artifacts/inference-lab-overview` directory as the Pages root:

- Build command: `npm ci --ignore-scripts && npm run typecheck && npm run validate-slides && npm run build`
- Build output directory: `dist/public`
- Node.js version: `22`

The included `wrangler.toml` uses the same output directory. The static frontend makes same-origin requests only; without API routes on the Pages origin, it falls back to the browser simulation.

## GitHub Pages

Enable **Settings → Pages → Build and deployment → GitHub Actions**. The workflow at `.github/workflows/deploy-github-pages.yml` builds the standalone frontend with the correct repository base path, adds a `404.html` fallback for client-side routes, and publishes it on pushes to `main` or manual workflow runs.

The frontend has no Replit plugins, runtime, credentials, or backend requirement. Live PyTorch inference is available only when a compatible API is deployed on the same origin; otherwise the interactive simulation remains available.
