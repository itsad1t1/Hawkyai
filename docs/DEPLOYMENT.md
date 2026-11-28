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


## Clerk sign-in

Connect the Clerk Marketplace integration to the frontend project. It manages `NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY` and `CLERK_SECRET_KEY` for the connected environments. Use Clerk development keys for a Vercel preview on the default domain. A Clerk production instance requires a custom domain you control and Clerk's production keys.

Set `HAWKY_APP_ORIGIN` in production to the canonical HTTPS frontend origin with no trailing slash. Vercel preview deployments use their deployment URL if no origin is configured. Configure `HAWKY_ALLOWED_EMAILS` with the verified email addresses invited to the workspace. Enable Clerk's restricted sign-up mode before admitting customer accounts.

Verify an invited member can sign in, save a question and a decision, and sign out. Verify an uninvited account is denied. The public /smoke endpoint remains available. The authenticated browser suite can use `HAWKY_E2E_STORAGE_STATE` pointing to a Playwright storage state for a Clerk test account in the configured environment. Keep the file outside the repository.

[Clerk deployment on Vercel](https://clerk.com/docs/guides/development/deployment/vercel)

## Neon Postgres

Neon supplies `DATABASE_URL` to the FastAPI project. Run `python -m app.migrate` from `backend` with the Neon connection variables before deploying changes that depend on a new schema. The migration command can use `DATABASE_URL_UNPOOLED` when available.

Set the same randomly generated `HAWKY_WORKSPACE_SECRET` of at least 32 characters as a server-only secret on both Vercel projects. Next.js uses it for short-lived requests to FastAPI. The database credentials belong only on FastAPI.

For a hosted demo that uses the existing backend, set a separate secret as `HAWKY_WORKSPACE_SECRET` on the frontend Preview environment and `HAWKY_WORKSPACE_PREVIEW_SECRET` on the backend Production environment. Demo requests use their own token audience and FastAPI stores their records under a separate account prefix.

To verify the storage API against an isolated Neon database, run `HAWKY_TEST_NEON=1 python -m pytest tests/test_workspace.py` with the migration applied. The integration test creates uniquely identified fixture accounts and removes its records.
