# Vercel deployment

Use two Git-connected projects so each app runs in its native Vercel framework.

1. In [Vercel New Project](https://vercel.com/new), import `itsad1t1/Hawkyai`. Set Root Directory to `backend`, select FastAPI, and use production branch `main`. Leave build and output overrides unset. The Python version comes from `.python-version`.
2. Deploy and open `https://<backend-domain>/api/v1/health`. Expect HTTP 200 and the documented JSON. The backend origin must be reachable by the frontend server. The public smoke route returns only fixed service metadata.
3. Import the same Git repository into a second project with Root Directory `frontend`, Next.js preset, Node.js 24, and production branch `main`. Use `npm ci` and `npm run build` if setting overrides. Leave the output directory at its default.
4. Set the frontend's server-only `BACKEND_API_URL` to the backend's HTTPS origin for Production and Preview. Preview can use the public smoke API or a stable preview backend. Redeploy after updating the variable.
5. Open the deployed frontend and select **Test connection**. Then open [GitHub Actions](https://github.com/itsad1t1/Hawkyai/actions), select **Integration smoke test**, choose **Run workflow**, and enter the accessible HTTPS frontend origin.
6. Verify the Vercel plan supports both Git-connected projects and check Python function limits for that account.

Vercel Git deployments run independently of the GitHub Actions checks. The hosted Playwright smoke test is run after deployment.

[Vercel monorepos](https://vercel.com/docs/monorepos) · [FastAPI on Vercel](https://vercel.com/docs/frameworks/backend/fastapi)


## Google sign-in

Create an OAuth client of type Web application in Google Cloud Console. Set its authorized redirect URI to the public frontend origin followed by /api/auth/callback/google. For the current production frontend use https://hawkyai-frontend.vercel.app/api/auth/callback/google. For local testing, add http://127.0.0.1:3000/api/auth/callback/google to a development client. If the Google consent screen is in testing mode, add the invited accounts as test users.

Set these server-only variables in the frontend Vercel project before deploying this phase:

| Variable | Value |
| --- | --- |
| HAWKY_APP_ORIGIN | The canonical production frontend origin with no trailing slash |
| HAWKY_AUTH_SECRET | A randomly generated secret containing at least 32 characters |
| HAWKY_ALLOWED_EMAILS | A comma-separated list of approved Gmail or Google Workspace addresses |
| GOOGLE_CLIENT_ID | Google Web application OAuth client ID |
| GOOGLE_CLIENT_SECRET | Google Web application OAuth client secret |

Verify sign-in with an invited account, refusal of an uninvited account, and sign-out against the canonical production domain. The public /smoke endpoint remains available for deployment pipeline checks. The local browser suite uses signed test sessions and does not log in to Google.

[Google OpenID Connect configuration](https://developers.google.com/identity/openid-connect/openid-connect)

## Neon Postgres

Neon supplies `DATABASE_URL` to the FastAPI project. Run `python -m app.migrate` from `backend` with the Neon connection variables before deploying changes that depend on a new schema. The migration command can use `DATABASE_URL_UNPOOLED` when available.

Set the same randomly generated `HAWKY_WORKSPACE_SECRET` of at least 32 characters as a server-only secret on both Vercel projects. Next.js uses it for short-lived requests to FastAPI. The database credentials belong only on FastAPI.

To verify the storage API against an isolated Neon database, run `HAWKY_TEST_NEON=1 python -m pytest tests/test_workspace.py` with the migration applied. The integration test creates uniquely identified fixture accounts and removes its records.
