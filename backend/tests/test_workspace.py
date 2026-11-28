import os
import secrets
from datetime import UTC, datetime, timedelta
from uuid import uuid4

import jwt
import psycopg
import pytest
from fastapi.testclient import TestClient

from main import app


def test_workspace_requires_a_server_token():
    with TestClient(app) as client:
        assert client.get("/api/v1/workspace").status_code == 401


def test_workspace_rejects_wrong_audience_and_expired_tokens(monkeypatch):
    key = str(uuid4())
    monkeypatch.setenv("HAWKY_WORKSPACE_SECRET", key)
    now = datetime.now(UTC)
    with TestClient(app) as client:
        for audience, issued in [
            ("another-app", now),
            ("hawky-workspace", now - timedelta(minutes=1)),
        ]:
            token = jwt.encode(
                {
                    "sub": "test-user",
                    "iss": "hawky-web",
                    "aud": audience,
                    "iat": issued,
                    "exp": issued + timedelta(seconds=30),
                },
                key,
                algorithm="HS256",
            )
            result = client.get(
                "/api/v1/workspace", headers={"Authorization": f"Bearer {token}"}
            )
            assert result.status_code == 401


@pytest.mark.skipif(
    os.getenv("HAWKY_TEST_NEON") != "1", reason="Requires a Neon connection"
)
def test_neon_saves_workspace_state_only_for_the_authenticated_account(monkeypatch):
    key = secrets.token_urlsafe(48)
    preview_key = secrets.token_urlsafe(48)
    monkeypatch.setenv("HAWKY_WORKSPACE_SECRET", key)
    monkeypatch.setenv("HAWKY_WORKSPACE_PREVIEW_SECRET", preview_key)
    owner, other = (f"smoke-{uuid4()}" for _ in range(2))

    def auth(subject, preview=False):
        now = datetime.now(UTC)
        token = jwt.encode(
            {
                "sub": subject,
                "iss": "hawky-web",
                "aud": "hawky-workspace-preview" if preview else "hawky-workspace",
                "iat": now,
                "exp": now + timedelta(seconds=30),
            },
            preview_key if preview else key,
            algorithm="HS256",
        )
        return {"Authorization": f"Bearer {token}"}

    route = "/api/v1/workspace"
    question = {
        "kind": "question",
        "id": str(uuid4()),
        "conversation": str(uuid4()),
        "question": "Synthetic persistence check",
    }
    decision = {
        "kind": "decision",
        "id": str(uuid4()),
        "finding": "fit",
        "decision": "Approved",
    }
    try:
        with TestClient(app) as client:
            assert (
                client.post(route, headers=auth(owner), json=question).status_code
                == 200
            )
            assert (
                client.post(route, headers=auth(owner), json=question).status_code
                == 200
            )
            assert (
                client.post(route, headers=auth(owner), json=decision).status_code
                == 200
            )
            assert client.get(route, headers=auth(owner, preview=True)).json() == {
                "conversations": [],
                "decisions": {},
            }
            assert (
                client.post(
                    route, headers=auth(owner, preview=True), json=question
                ).status_code
                == 200
            )
            assert client.get(route, headers=auth(owner, preview=True)).json()[
                "conversations"
            ][0]["questions"] == [question["question"]]
            assert client.get(route, headers=auth(owner)).json() == {
                "conversations": [
                    {
                        "id": question["conversation"],
                        "questions": [question["question"]],
                    }
                ],
                "decisions": {"fit": "Approved"},
            }
            assert client.get(route, headers=auth(other)).json() == {
                "conversations": [],
                "decisions": {},
            }
            assert (
                client.post(
                    route,
                    headers=auth(owner),
                    json={**decision, "id": str(uuid4()), "decision": None},
                ).json()["decisions"]
                == {}
            )
    finally:
        with psycopg.connect(
            os.environ["DATABASE_URL"], connect_timeout=10
        ) as connection:
            subjects = (owner, f"preview:{owner}")
            connection.execute(
                "DELETE FROM hawky_questions WHERE subject IN (%s, %s)", subjects
            )
            connection.execute(
                "DELETE FROM hawky_decisions WHERE subject IN (%s, %s)", subjects
            )
