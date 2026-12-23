"""Explicit, admin-only provisioning for a dedicated VNMED24 staging project."""
import os
from pathlib import Path

from alembic import command
from alembic.config import Config
from psycopg import sql

from app.core.db import engine
from app.seed_demo import seed


def _enable_vector_extension(db) -> None:
    """Enable pgvector in schema extensions (Supabase) with safe fallback for local PG."""
    db.exec_driver_sql("CREATE SCHEMA IF NOT EXISTS extensions")
    db.exec_driver_sql("CREATE EXTENSION IF NOT EXISTS vector WITH SCHEMA extensions")


def _grant_api_role_privileges(db) -> None:
    """Apply least-privilege DML grants (no DDL) for vnmed24_api."""
    db.exec_driver_sql("GRANT USAGE ON SCHEMA vnmed24 TO vnmed24_api")
    db.exec_driver_sql("GRANT USAGE ON SCHEMA extensions TO vnmed24_api")
    db.exec_driver_sql(
        "GRANT SELECT, INSERT, UPDATE, DELETE ON ALL TABLES IN SCHEMA vnmed24 TO vnmed24_api"
    )
    db.exec_driver_sql(
        "REVOKE INSERT, UPDATE, DELETE ON vnmed24.alembic_version FROM vnmed24_api"
    )
    db.exec_driver_sql(
        "GRANT USAGE, SELECT ON ALL SEQUENCES IN SCHEMA vnmed24 TO vnmed24_api"
    )
    db.exec_driver_sql(
        "ALTER DEFAULT PRIVILEGES IN SCHEMA vnmed24 "
        "GRANT SELECT, INSERT, UPDATE, DELETE ON TABLES TO vnmed24_api"
    )
    db.exec_driver_sql(
        "ALTER DEFAULT PRIVILEGES IN SCHEMA vnmed24 "
        "GRANT USAGE, SELECT ON SEQUENCES TO vnmed24_api"
    )


def provision(password: str) -> None:
    if len(password) < 32:
        raise ValueError("Use a generated app password of at least 32 characters")
    with engine.begin() as db:
        db.exec_driver_sql("CREATE SCHEMA IF NOT EXISTS vnmed24")
        db.exec_driver_sql("REVOKE ALL ON SCHEMA vnmed24 FROM PUBLIC")
        _enable_vector_extension(db)
        if db.exec_driver_sql("SELECT current_schema()").scalar_one() != "vnmed24":
            raise RuntimeError("Refusing to migrate outside vnmed24")

    command.upgrade(Config("alembic.ini"), "head")
    seed()
    with engine.begin() as db:
        conn = db.connection.driver_connection
        if not db.exec_driver_sql("SELECT 1 FROM pg_roles WHERE rolname='vnmed24_api'").scalar():
            verifier = conn.pgconn.encrypt_password(
                password.encode(), b"vnmed24_api", b"scram-sha-256"
            )
            with conn.cursor() as cursor:
                cursor.execute(
                    sql.SQL("CREATE ROLE vnmed24_api LOGIN PASSWORD {}").format(
                        sql.Literal(verifier.decode())
                    )
                )
        _grant_api_role_privileges(db)


if __name__ == "__main__":
    if os.environ.get("DB_TARGET") != "supabase" or os.environ.get("SUPABASE_ROLE") != "postgres":
        raise SystemExit("Use the Supabase setup service")
    provision(Path("/run/secrets/app_password").read_text(encoding="utf-8-sig").rstrip("\r\n"))
    print("VNMED24 schema, pgvector, migrations, grants and demo data ready.")
