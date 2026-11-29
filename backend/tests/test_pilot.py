import io
import json
from datetime import UTC, datetime, timedelta
from pathlib import Path

import jwt
import pytest
from fastapi.testclient import TestClient

from app import account_analytics, intelligence, pilot, simulation
from app.pilot_data import SourceBundle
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


def test_active_sample_updates_dashboard_evidence_and_simulation(client, monkeypatch):
    sample = (
        Path(__file__).resolve().parents[2]
        / "frontend/public/samples/breltz-return-pilot.json"
    )
    bundle = SourceBundle.model_validate_json(sample.read_text(encoding="utf-8"))

    def lookup(subject):
        assert subject == "pilot-test"
        return bundle

    for module in (account_analytics, intelligence, pilot, simulation):
        monkeypatch.setattr(module, "active_dataset", lookup)

    data = client.get("/api/v1/dataset/dashboard").json()
    assert data["name"] == "Breltz discovery simulation"
    month = data["overview"]["months"][-1]
    assert month["totals"]["orders"] == 254
    assert month["totals"]["returns"] == 47
    assert month["contribution_margin_pct"] is not None
    assert data["returns"]["return_to_origin"] == {
        "orders": 133,
        "count": 9,
        "rate": 6.8,
    }
    assert len(data["creatives"]) == 4
    assert all(row["evidence"] for row in data["findings"])

    answer = client.post(
        "/api/v1/agent/ask", json={"question": "Compare all channels"}
    ).json()
    assert "Self website 50/238" in answer["answer"]
    assert "Corporate gifting" in answer["answer"]
    assert answer["method"] == "Uploaded simulation data"
    assert client.get("/api/v1/pilot").json()["mode"] == "active"
    sample_spec = client.post(
        "/api/v1/pilot/claim", json={"sku": "Campus 22L", "laptop": 15.6}
    ).json()
    assert sample_spec["status"] == "Hold for review"

    single = {
        "period": "2026-08",
        "channels": ["Myntra"],
        "orders": 39,
        "baseline": 100 * 12 / 39,
        "after": 8,
    }
    multiple = {
        "period": "2026-08",
        "channels": ["Myntra", "Amazon"],
        "orders": 100,
        "baseline": 20,
        "after": 8,
    }
    single_result = client.post("/api/v1/simulation", json=single).json()
    multi_result = client.post("/api/v1/simulation", json=multiple).json()
    assert single_result["baselineReturns"] == 12
    assert multi_result["baselineReturns"] == 20
    assert single_result["effectivePickup"] > multi_result["effectivePickup"]


def test_uploaded_orders_without_cost_sources_never_inherit_demo_margin(
    client, monkeypatch
):
    bundle = SourceBundle.model_validate(
        {
            "orders": [
                {
                    "id": "NEW",
                    "placed": "2026-11-04",
                    "channel": "Amazon",
                    "payment": "Prepaid",
                    "pincode": "560001",
                    "sku": "Custom SKU",
                    "color": "Blue",
                    "cohort": "Regular",
                    "status": "returned",
                    "gross": 900,
                    "refund": 420,
                    "cogs": 100,
                    "fees": 20,
                    "outbound": 50,
                }
            ],
        }
    )
    monkeypatch.setattr(account_analytics, "active_dataset", lambda _subject: bundle)
    data = client.get("/api/v1/dataset/dashboard").json()
    assert data["overview"]["months"][0]["contribution_margin_pct"] is None
    assert data["returns"]["top_reason"] is None
    assert data["creatives"] == []
