# Hawky Return Intelligence

Hawky Return Intelligence is a return-analysis workspace for Breltz Bags. The mock UI covers Intelligence Agent, Overview, Returns, Creatives, Investigations, Actions, Simulation, and Sources. It includes fixture-based conversations, browser-local approvals, and editable what-if scenarios.

- `frontend/` contains Next.js, strict TypeScript, Tailwind, and browser tests.
- `backend/` contains FastAPI, Python 3.12 dependency locks, and contract tests.
- `.github/workflows/` runs frontend, backend, and browser integration checks.

## Run locally

Use Node.js 24 and Python 3.12. From the repo root, in PowerShell:

```powershell
cd backend
python -m venv .venv
.venv/Scripts/python.exe -m pip install -r requirements.txt -r requirements-dev.txt
.venv/Scripts/python.exe -m uvicorn main:app --reload --port 8000
```

If Python 3.12 is managed by uv, create the environment with `uv venv --python 3.12 --seed .venv`. On Unix, use `.venv/bin/python`.

In a second terminal from the repo root:

```sh
cd frontend
npm ci
npm run dev
```

Open [the workspace](http://localhost:3000/overview) to review the UI. Open [the smoke page](http://localhost:3000/smoke) and select **Test connection**. Expect **Backend: connected · v0.1.0**. Stop the API and click again to see **Backend: unavailable**. Restart it and retry to verify recovery. The direct [API](http://127.0.0.1:8000/api/v1/health) and [OpenAPI docs](http://127.0.0.1:8000/docs) are also available.

## Verify changes

From `backend/`, use venv Python to run `-m ruff check .`, `-m ruff format --check .`, and `-m pytest`. From `frontend/`, run:

```sh
npm run lint
npm run typecheck
npm test
npm run build
npx playwright install chromium
npm run test:e2e
```

Stop development servers before running Playwright. It starts the Next.js production build and Uvicorn on ports 3000 and 8000. Set `SMOKE_PYTHON` to the absolute path of the backend venv Python or put the venv on PATH.

See [Vercel setup](docs/DEPLOYMENT.md) and the [API contract](contracts/api-contracts.md).
