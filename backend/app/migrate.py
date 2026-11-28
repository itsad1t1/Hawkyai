import os
from pathlib import Path

import psycopg


def migrate():
    url = os.getenv("DATABASE_URL_UNPOOLED") or os.environ["DATABASE_URL"]
    directory = Path(__file__).resolve().parents[1] / "migrations"
    with psycopg.connect(url, connect_timeout=10) as connection:
        for migration in sorted(directory.glob("*.sql")):
            connection.execute(migration.read_text(encoding="utf-8"))
    print("Workspace database migration complete.")


if __name__ == "__main__":
    migrate()
