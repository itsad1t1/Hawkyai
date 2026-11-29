import io
import json
from datetime import UTC, datetime, timedelta

import jwt
import pytest
from fastapi.testclient import TestClient

from app import intelligence
from main import app


@pytest.fixture
def client(monkeypatch):
    secret = "only-for-tests-synthetic-workspace-secret"
    monkeypatch.setenv("HAWKY_WORKSPACE_SECRET", secret)
    monkeypatch.delenv("GROQ_API_KEY", raising=False)
    now = datetime.now(UTC)
    token = jwt.encode(
        {
            "iss": "hawky-web",
            "aud": "hawky-workspace",
            "sub": "pilot-test",
            "iat": now,
            "exp": now + timedelta(seconds=30),
        },
        secret,
        algorithm="HS256",
    )
    with TestClient(app, headers={"Authorization": f"Bearer {token}"}) as client:
        yield client


def test_pilot_reconciles_loaded_sample(client):
    bundle = client.get("/api/v1/pilot/sample").json()
    response = client.post("/api/v1/pilot/analyze", json=bundle)
    assert response.status_code == 200
    report = response.json()
    assert report["mode"] == "submitted"
    cod = next(row for row in report["payment"] if row["label"] == "COD")
    assert (cod["attempted"], cod["delivered"], cod["rto"], cod["returned"]) == (
        5,
        3,
        2,
        2,
    )
    assert {row["label"] for row in report["channels"]} >= {
        "Corporate gifting",
        "Popups",
    }
    assert sum(report["attribution"].values()) == 14
    assert report["attribution"] == {
        "UTM": 3,
        "Creator code": 3,
        "Survey": 1,
        "Unknown": 7,
    }
    assert (
        report["ledger"]["retained"]
        == report["ledger"]["gross"] - report["ledger"]["refunds"]
    )
    assert report["ledger"]["inTransit"] == 1
    assert report["findings"] == []
    bundle["inspections"].pop()
    report = client.post("/api/v1/pilot/analyze", json=bundle).json()
    assert report["ledger"]["missingInspections"] == 1
    assert report["ledger"]["margin"] is None
    bundle["tickets"][0]["order_id"] = "missing"
    assert client.post("/api/v1/pilot/analyze", json=bundle).status_code == 422
    assert TestClient(app).get("/api/v1/pilot").status_code == 401


def test_return_claim_scorecard_and_simulation(client):
    assert (
        client.post("/api/v1/pilot/claim", json={"capacity": 30, "laptop": 16}).json()[
            "status"
        ]
        == "Hold for review"
    )
    assert (
        client.post(
            "/api/v1/pilot/claim", json={"capacity": 28, "laptop": 15.6}
        ).json()["issues"]
        == []
    )
    cx = client.post(
        "/api/v1/pilot/cx",
        json={"orderId": "W03", "reason": "Laptop fit", "detail": "Did not arrive"},
    ).json()
    assert cx["signal"] == "Delivery exception"
    assert cx["detail"] == "Did not arrive"
    quarter = {
        "return_rate": 12,
        "margin": 18,
        "conversion_delta": 0,
        "volume_delta": 0,
    }
    assert not client.post("/api/v1/pilot/scorecard", json=quarter).json()["met"]
    quarter["return_rate"] = 11.9
    assert client.post("/api/v1/pilot/scorecard", json=quarter).json()["met"]
    scenario = {"orders": 2500, "baseline": 21.5, "after": 8, "pickup": 165}
    result = client.post("/api/v1/simulation", json=scenario).json()
    assert (
        result["baselineReturns"],
        result["scenarioReturns"],
        result["pickupSavings"],
    ) == (538, 200, 55770)
    scenario.update(
        coverage=50, lowRate=5, shopifyPickup=0, refund=2000, channel="Shopify"
    )
    result = client.post("/api/v1/simulation", json=scenario).json()
    assert result["effectiveRate"] == 14.75
    assert result["low"] == {"returns": 331, "savings": 0, "refunds": 414000}
    assert (
        client.post("/api/v1/simulation", json={**scenario, "after": -1}).status_code
        == 422
    )


def test_agent_rejects_unknown_model_citations(client, monkeypatch):
    monkeypatch.setenv("GROQ_API_KEY", "test-key")

    def model_returning(*ids):
        body = json.dumps(
            {"choices": [{"message": {"content": json.dumps({"ids": ids})}}]}
        )
        return lambda *_args, **_kwargs: io.BytesIO(body.encode())

    monkeypatch.setattr(intelligence, "urlopen", model_returning("missing"))
    result = client.post(
        "/api/v1/agent/ask", json={"question": "Does the 16-inch laptop fit?"}
    ).json()
    assert result["method"] == "Fixture search"
    assert result["findings"][0]["sources"][0]["id"] == "W05"
    monkeypatch.setattr(intelligence, "urlopen", model_returning("colour"))
    result = client.post(
        "/api/v1/agent/ask", json={"question": "Check the colour reel"}
    ).json()
    assert result["method"] == "Groq evidence selection"
    assert result["findings"][0]["sources"][0]["id"] == "W01"
