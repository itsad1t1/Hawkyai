# Project status

Phase 2 is ready for customer workspace review. Hawky Return Intelligence provides eight workspace pages for Breltz Bags. Overview combines return metrics from the Self website, Amazon, and Myntra. Returns uses the combined rate in its first stat. The UI uses typed fixtures for Intelligence Agent conversations, investigation evidence, and Simulation. Conversations and action approvals are browser-local.

The application root opens Overview. Phase 1’s smoke page is available at `/smoke` and still verifies the real Next.js-to-FastAPI health request. Vercel hosted connectivity passed during Phase 1. The Vercel Git integration was still pending when Phase 2 began.

User review is the next gate. Backend business services and live AI are scheduled after frontend validation.

The sign-in phase uses Clerk. Any signed-in account can access the demo, and saved records are scoped to each account. Neon Postgres is attached to the FastAPI project. Intelligence Agent questions and action decisions use the authenticated workspace storage API. The fixture agent still computes demo answers from the bundled records. Older anonymous browser data has no account association and is not imported.
