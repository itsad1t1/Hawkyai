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
