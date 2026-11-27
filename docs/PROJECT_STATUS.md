# Project status

Phase 1 contains one temporary Next.js page, one FastAPI health endpoint, and a Next.js forwarding route. GitHub Actions runs checks on pushes and pull requests to main. The Playwright workflow also accepts a deployed frontend origin.

Local verification passed with Node.js 24.14.0, Next.js 16.4.6, Python 3.12.14, and FastAPI 0.165.0. ESLint, TypeScript, the Next.js production build, and Ruff passed. Vitest passed two component tests, Pytest passed two contract tests, and Playwright passed the browser-to-FastAPI smoke test against the production build.

The local Vercel CLI and browser session require sign-in. The hosted check requires two Git-connected projects. See [deployment](DEPLOYMENT.md).

The next phase is the production UI on typed fixtures, after the user verifies the smoke pipeline.
