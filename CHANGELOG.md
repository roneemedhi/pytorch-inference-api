# Changelog

## [0.1.0] - 2026-12-31
- Classified honestly: this is an API monorepo, not a single UI app. The two served UI surfaces, /demo playground and /metrics dashboard, got the treatment.
- Demo and metrics CSS and JS extracted to external files served by the API, CSP script-src 'self' with no unsafe-inline on /demo and /metrics.
- Real light and dark themes with pre-paint theme.js, batch count clamped 0 to 100 and numeric cap 1,000,000 explained. No 3D, an API playground does not need it.
- Other artifacts (film, overview, mockup sandbox) left untouched in this PR, they are separate frontends needing their own pass.


All notable changes to Pytorch Inference Api are documented here.

## [Unreleased]
- Repository standardisation: documentation, community files, CI and smoke tests.
