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
