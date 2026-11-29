from datetime import UTC, datetime, timedelta

import jwt
from fastapi.testclient import TestClient

from main import app


def test_analytics_requires_an_authenticated_backend_call():
    with TestClient(app) as client:
        assert client.get("/api/v1/overview").status_code == 401
        assert client.get("/api/v1/analytics/returns").status_code == 401


def test_overview_and_returns_share_the_same_synthetic_totals(monkeypatch):
    key = "local-analytics-testing-secret-long-enough"
    monkeypatch.setenv("HAWKY_WORKSPACE_SECRET", key)
    issued = datetime.now(UTC)
    token = jwt.encode(
        {
            "sub": "analytics-test",
            "iss": "hawky-web",
            "aud": "hawky-workspace",
            "iat": issued,
            "exp": issued + timedelta(seconds=30),
        },
        key,
        algorithm="HS256",
    )
    headers = {"Authorization": f"Bearer {token}"}
    with TestClient(app) as client:
        overview = client.get("/api/v1/overview", headers=headers)
        result = client.get("/api/v1/analytics/returns", headers=headers)
    assert overview.status_code == result.status_code == 200
    july, august = overview.json()["months"]
    returns = result.json()
    assert july["totals"] == {"orders": 2080, "returns": 457, "rate": 22.0}
    assert august["totals"] == {"orders": 2200, "returns": 459, "rate": 20.9}
    assert returns["month"] == august
    assert returns["return_to_origin"] == {"orders": 1250, "count": 52, "rate": 4.2}
    assert returns["top_reason"] == {"name": "Laptop fit", "value": 88}
    assert august["net_revenue_inr"] is None
    assert august["contribution_margin_pct"] is None
    assert august["channels"][0]["gross_sales_inr"] == 2480000
    assert all(row["gross_sales_inr"] is None for row in august["channels"][1:])
    assert (
        sum(row["value"] for row in returns["reasons"]) == returns["website"]["returns"]
    )
    for group in ("products", "cohorts"):
        assert (
            sum(row["orders"] for row in returns[group]) == returns["website"]["orders"]
        )
        assert (
            sum(row["returns"] for row in returns[group])
            == returns["website"]["returns"]
        )
