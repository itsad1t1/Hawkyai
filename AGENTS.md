# Project instructions

Breltz Bags needs evidence-backed analysis of returns, channel and creative performance, revenue leakage, and corrective actions. Distinguish discovery facts, synthetic records, and causal evidence.

Use one GitHub monorepo with Next.js App Router, strict TypeScript, Tailwind, and Recharts in frontend. Use Python 3.12, FastAPI, Pydantic, and native Python in backend. Use GitHub Actions and two Vercel projects. The future AI stack is minimal LangChain with Groq openai/gpt-oss-20b. Keep credentials server-side.

Maintain a modular monolith. Bundle read-only synthetic data, compute business metrics in Python, and validate AI evidence against source records. Use managed Neon Postgres for approved persistent workspace data. Until the persistence migration is complete, browser localStorage may hold non-sensitive demo workflow state scoped to the signed-in user. Use no additional model provider, application hosting, containers, or Shadcn UI.

Respect the user's verification gates. Start with the smoke pipeline, then build the production UI with typed mocks, then implement business services and integration. Review diffs, run the matching tests, update project status, and commit each completed phase.
