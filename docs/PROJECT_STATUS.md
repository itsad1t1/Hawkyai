# Project status

Hawky Return Intelligence provides nine workspace pages for the Breltz Bags demo. Overview combines return metrics from the Self website, Amazon, and Myntra. Returns uses the combined rate in its first stat. Pilot analysis adds an independent, order-level fixture that includes corporate gifting and popups.

The application root opens Overview. Phase 1’s smoke page is available at `/smoke` and still verifies the real Next.js-to-FastAPI health request. Vercel hosted connectivity passed during Phase 1. The Vercel Git integration was still pending when Phase 2 began.

The sign-in phase uses Clerk. Any signed-in account can access the demo, and saved records are scoped to each account. Neon Postgres is attached to the FastAPI project. Intelligence Agent questions and action decisions use the authenticated workspace storage API.

Overview, Returns, and Creative metrics read authenticated FastAPI analytics endpoints. Simulation uses the authenticated dashboard baseline and the FastAPI scenario calculator. Source cards show the provider marks for Shopify, Meta Ads, Freshdesk, Amazon, and Myntra.

The Pilot analysis page joins orders with support and QC, computes cohort returns, website RTO, creative ROAS, and the reverse cost ledger, and runs claim, support intake, and quarterly scorecard checks. Tool form results are request-scoped. Agent questions and action decisions continue to persist per account. The Agent retrieves validated record IDs through FastAPI and can optionally use Groq for the default demo evidence selection.

Customer data imports require normalized, de-identified exports. Live source connections and a real two-quarter baseline need Breltz access. Clerk live sign-in requires the production domain and Clerk production keys. See the [assignment one-pager](ASSIGNMENT_ONE_PAGER.md) for the pilot scope and success criteria.

Pilot analysis accepts validated [account dataset uploads](DATA_UPLOAD.md). An upload powers Overview, Returns, Creatives, Investigations, Actions, Simulation, Sources, and the Intelligence Agent. Saved action decisions are scoped to the active dataset revision.

Simulation reconciles uploaded refunds and reverse costs with the contribution ledger to calculate net impact, projected margin, break-even, and payback. Older uploads use editable zero-cost assumptions when implementation costs were omitted.
