import os
from typing import Annotated

from fastapi import APIRouter, Depends
from psycopg.types.json import Jsonb

from .pilot_data import SourceBundle
from .workspace import actor, database

router = APIRouter(prefix="/api/v1/dataset")


def active_dataset(subject: str) -> SourceBundle | None:
    # Local fixture runs have no database. A hosted storage error is surfaced by database().
    if not os.getenv("DATABASE_URL") and not os.getenv("VERCEL"):
        return None
    with database() as connection:
        row = connection.execute(
            "SELECT document FROM hawky_datasets WHERE subject = %s", (subject,)
        ).fetchone()
    return SourceBundle.model_validate(row[0]) if row else None


@router.post("")
def upload_dataset(bundle: SourceBundle, subject: Annotated[str, Depends(actor)]):
    with database() as connection:
        row = connection.execute(
            """
            INSERT INTO hawky_datasets (subject, document) VALUES (%s, %s)
            ON CONFLICT (subject) DO UPDATE SET
              document = EXCLUDED.document, uploaded_at = now()
            RETURNING uploaded_at
            """,
            (subject, Jsonb(bundle.model_dump(mode="json", exclude_unset=True))),
        ).fetchone()
    return {"name": bundle.name, "orders": len(bundle.orders), "uploadedAt": row[0]}
