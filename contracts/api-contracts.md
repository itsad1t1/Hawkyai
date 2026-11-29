# Smoke API contract

`GET /api/v1/health` returns HTTP 200:

```json
{
  "status": "ok",
  "service": "breltz-return-intelligence-api",
  "version": "0.1.0",
  "data_mode": "synthetic",
  "ai_enabled": false
}
```

FastAPI attaches an `X-Request-ID`. `GET /api/connection` on Next.js returns the validated payload or HTTP 502 and `{"code":"backend_unavailable","message":"Could not reach the backend."}`. Both responses disable caching.

## Synthetic analytics

Next.js requests these FastAPI endpoints after Clerk session validation. Each call uses the same short-lived, server-signed token as the workspace API. Guests cannot access the endpoints. Both responses have `data_mode: "synthetic"` and are served without caching.

- `GET /api/v1/overview` returns `months` in chronological order. Each month contains raw channel counts, one-decimal percentage rates, weighted totals, and financial coverage. Currency amounts use INR as integers. Unavailable financial amounts and rates are `null`.
- `GET /api/v1/analytics/returns` returns the latest month using the same shape, plus its website counts, reason distribution, top reason, SKU breakdown, customer cohorts, separate return-to-origin totals, and the Grade A sample rate. Reasons, SKUs, and cohorts are website-only.

The total return rate divides customer-initiated returns by eligible orders across channels. Return-to-origin orders are tracked separately.

## Authenticated pilot

- `GET /api/v1/analytics/creatives` computes dashboard ROAS from synthetic spend, gross revenue, and refunds.
- `GET /api/v1/pilot` analyzes the bundled synthetic pilot sample. `GET /api/v1/pilot/sample` returns the normalized input schema by example.
- `POST /api/v1/pilot/analyze` accepts JSON with up to 2,000 orders and optional `tickets`, `inspections`, and `spend` arrays. Order IDs are unique. Ticket and inspection rows join by `order_id`. Money is integer INR and refunds are required, with zero used when applicable. Spend is unique per creative and month and must cover the same date range as the orders. Recognized UTM and survey values match creative names in spend. The response distinguishes submitted inputs from the fixture and suppresses contribution if return inspections are missing.
- `POST /api/v1/pilot/cx`, `/claim` and `/scorecard` return guidance, claim review, and quarterly outcomes respectively. The response does not trigger external actions.
- `POST /api/v1/simulation` computes rounded scenario orders and returns, recovery economics, and sensitivities. None of the projections establish an observed effect.
- `POST /api/v1/agent/ask` resolves evidence IDs to the bundled synthetic records. Optional Groq selection is restricted to verified IDs. The caller receives the retrieval method, findings, and linked sources.

## Active account dataset

- `POST /api/v1/dataset` validates the normalized bundle and atomically replaces the signed account’s active dataset. `GET /api/v1/dataset/dashboard` returns the derived views or `null` for an account without an upload.
- The Pilot report, Intelligence Agent, Simulation pickup costs, and product-spec checks read the active dataset when present. There is no cross-account sharing. The frontend caps file uploads at 2 MB.
- Uploaded reports track post-delivery returns separately from RTO. Missing spend or QC coverage leaves the affected financial estimate unavailable. See [upload fields](../docs/DATA_UPLOAD.md).
