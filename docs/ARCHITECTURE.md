# Architecture

```mermaid
flowchart LR
  Browser["Smoke page"] --> Next["Next.js /api/connection"]
  Next --> FastAPI["FastAPI /api/v1/health"]
  GitHub --> CI["Lint, tests, build, browser smoke"]
  GitHub --> Vercel["Two Git-connected Vercel projects"]
```

The same-origin route validates the upstream response and returns HTTP 502 when unavailable. Its destination is supplied by server configuration.

Future modules within FastAPI cover ingestion of synthetic JSON and CSV, deterministic analytics, Groq-assisted evidence interpretation, decisions, and simulated experiments. The frontend will switch from typed mock adapters to the business API during integration.
