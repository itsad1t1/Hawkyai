# Development roadmap

1. Smoke infrastructure. The browser reaches FastAPI through Next.js locally, on GitHub Actions, and after connecting the two hosted projects.
2. Production UI. Review accessible Hawky.ai references, define design tokens, and build the seven workspace pages and contextual assistant on typed fixtures. Verify the UI with the user.
3. Frontend QA. Verify responsive layouts, accessibility, and loading, empty, error, and unavailable states.
4. Synthetic data. Generate and validate seeded source datasets and separately reviewed evaluation cases.
5. Business APIs. Implement ingestion, deterministic return analytics, financial metrics, and evidence-bearing contracts.
6. Agent. Implement Groq GPT-OSS 20B with constrained retrieval, structured output, and evidence verification.
7. Decisions and experiments. Validate recommendations and label all simulated outcomes.
8. Integration. Replace fixture adapters with REST requests and verify each workflow.
9. Release. Verify deployed performance, end-to-end flows, and assignment documentation.

Use the user's verification gates before moving to the next stage.
