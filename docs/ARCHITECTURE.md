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

## Demo persona personalization

The App Router workspace layout mounts one React PersonaProvider for all seven pages. The workspace feature owns typed persona definitions, the provider, and fixture adapters. The definitions describe objectives, KPIs, investigation and action priority, navigation focus, and mock question topics. Shared components render the selected configuration.

Persona IDs are stored in localStorage. The provider resolves older display-name selections, falls back to Growth for invalid values, and renders a neutral loading state while reading browser storage. Browsers that block storage can still switch roles for the current session. Persona choice and the My team filter affect presentation only. Approval decisions remain browser-local and use their existing storage key.

The assistant uses configured mock questions and fixture-based answers, with a page-specific suggestion. Cohorts, coverage, and unavailable metrics retain the original fixture limitations.
