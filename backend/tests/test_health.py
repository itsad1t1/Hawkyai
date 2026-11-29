import asyncio
from uuid import UUID

import httpx

from main import app


async def get(path: str) -> httpx.Response:
    async with httpx.AsyncClient(
        transport=httpx.ASGITransport(app=app), base_url="http://testserver"
    ) as client:
        return await client.get(path)


def test_health_contract():
    response = asyncio.run(get("/api/v1/health"))
    assert response.status_code == 200
    assert response.json() == {
        "status": "ok",
        "service": "breltz-return-intelligence-api",
        "version": "0.1.0",
        "data_mode": "synthetic",
        "ai_enabled": False,
    }
    assert response.headers["cache-control"] == "no-store"
    assert UUID(hex=response.headers["x-request-id"]).version == 4


def test_future_api_is_not_exposed():
    assert asyncio.run(get("/api/v1/creatives")).status_code == 404
