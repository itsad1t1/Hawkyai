import os
from contextlib import contextmanager
from typing import Annotated, Literal
from uuid import UUID

import jwt
import psycopg
from fastapi import APIRouter, Depends, HTTPException
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer
from pydantic import BaseModel, Field, StringConstraints

router = APIRouter(prefix="/api/v1/workspace")
credentials = HTTPBearer(auto_error=False)
Decision = Literal["Approved", "Rejected"]
Finding = Literal["fit", "capacity", "listing", "marketplace", "colour", "bracketing"]
Question = Annotated[
    str, StringConstraints(strip_whitespace=True, min_length=1, max_length=300)
]


class AddQuestion(BaseModel):
    kind: Literal["question"]
    id: UUID
    conversation: UUID
    question: Question


class SetDecision(BaseModel):
    kind: Literal["decision"]
    id: UUID
    finding: Finding
    decision: Decision | None


Change = Annotated[AddQuestion | SetDecision, Field(discriminator="kind")]


def actor(
    authorization: Annotated[HTTPAuthorizationCredentials | None, Depends(credentials)],
) -> str:
    if not authorization:
        raise HTTPException(401, "Authentication required")
    for variable, audience, prefix in (
        ("HAWKY_WORKSPACE_SECRET", "hawky-workspace", ""),
        ("HAWKY_WORKSPACE_PREVIEW_SECRET", "hawky-workspace-preview", "preview:"),
    ):
        key = os.getenv(variable, "")
        if len(key) < 32:
            continue
        try:
            claims = jwt.decode(
                authorization.credentials,
                key,
                algorithms=["HS256"],
                issuer="hawky-web",
                audience=audience,
                options={"require": ["exp", "iat", "sub"]},
            )
            if (
                1 <= len(claims["sub"]) <= 255
                and 0 < claims["exp"] - claims["iat"] <= 60
            ):
                return prefix + claims["sub"]
        except (jwt.InvalidTokenError, TypeError):
            continue
    raise HTTPException(401, "Authentication required")


@contextmanager
def database():
    url = os.getenv("DATABASE_URL")
    if not url:
        raise HTTPException(503, "Workspace storage is unavailable")
    try:
        with psycopg.connect(
            url, connect_timeout=8, prepare_threshold=None
        ) as connection:
            yield connection
    except psycopg.Error as error:
        raise HTTPException(503, "Workspace storage is unavailable") from error


def snapshot(connection, subject):
    decisions = dict(
        connection.execute(
            """
            SELECT DISTINCT ON (finding) finding, decision
              FROM hawky_decisions WHERE subject = %s
               AND dataset_uploaded_at IS NOT DISTINCT FROM
                   (SELECT uploaded_at FROM hawky_datasets WHERE subject = %s)
             ORDER BY finding, sequence DESC
            """,
            (subject, subject),
        ).fetchall()
    )
    conversations = connection.execute(
        """
            SELECT conversation, array_agg(question ORDER BY sequence)
              FROM hawky_questions WHERE subject = %s
             GROUP BY conversation ORDER BY max(sequence) DESC LIMIT 50
            """,
        (subject,),
    ).fetchall()
    return {
        "decisions": {
            finding: outcome for finding, outcome in decisions.items() if outcome
        },
        "conversations": [
            {"id": identity, "questions": questions}
            for identity, questions in conversations
        ],
    }


@router.get("")
def read_workspace(subject: Annotated[str, Depends(actor)]):
    with database() as connection:
        return snapshot(connection, subject)


@router.post("")
def write_workspace(change: Change, subject: Annotated[str, Depends(actor)]):
    with database() as connection:
        if isinstance(change, AddQuestion):
            connection.execute(
                """
                INSERT INTO hawky_questions (subject, event, conversation, question)
                VALUES (%s, %s, %s, %s) ON CONFLICT (subject, event) DO NOTHING
                """,
                (subject, change.id, change.conversation, change.question),
            )
        else:
            connection.execute(
                """
                INSERT INTO hawky_decisions (subject, event, finding, decision, dataset_uploaded_at)
                VALUES (%s, %s, %s, %s, (SELECT uploaded_at FROM hawky_datasets WHERE subject = %s))
                ON CONFLICT (subject, event) DO NOTHING
                """,
                (subject, change.id, change.finding, change.decision, subject),
            )
        return snapshot(connection, subject)
