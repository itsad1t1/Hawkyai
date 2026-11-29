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
