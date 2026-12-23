"""SQLAlchemy Core database engine and transaction helpers."""
from collections.abc import Iterator
from contextlib import contextmanager
import os
from pathlib import Path
import re

from sqlalchemy import URL, Connection, create_engine, event


def configure_schema(target) -> None:
    # Prioritize vnmed24 schema, then extensions (pgvector on Supabase), then public.
    @event.listens_for(target, "connect")
    def set_path(connection, _):
        previous = connection.autocommit
        connection.autocommit = True
        try:
            with connection.cursor() as cursor:
                cursor.execute("SET search_path TO vnmed24, extensions, public")
        finally:
            connection.autocommit = previous


def build_engine():
    target = os.getenv("DB_TARGET", "local")
    if target == "local":
        return create_engine(
            URL.create(
                "postgresql+psycopg",
                username="vnmed24",
                password=os.environ["POSTGRES_PASSWORD"],
                port=int(os.getenv("POSTGRES_PORT", "5432")),
                host=os.getenv("POSTGRES_HOST", "db"),
                database=os.getenv("POSTGRES_DB", "vnmed24"),
            ),
            pool_pre_ping=True,
            connect_args={"connect_timeout": 3},
        )
    if target != "supabase":
        raise ValueError("Unknown DB_TARGET")

    ref = os.getenv("SUPABASE_PROJECT_REF", "")
    host = os.getenv("SUPABASE_HOST", "")
    role = os.getenv("SUPABASE_ROLE", "")
    ca = Path(os.getenv("SUPABASE_CA_FILE", ""))
    password = Path(os.getenv("SUPABASE_PASSWORD_FILE", ""))
    if not re.fullmatch(r"[a-z0-9]{20}", ref):
        raise ValueError("Invalid Supabase project reference")
    if not re.fullmatch(r"[a-z0-9-]+\.pooler\.supabase\.com", host):
        raise ValueError("Expected a Supabase session pooler hostname")
    if role not in {"postgres", "vnmed24_api"}:
        raise ValueError("Invalid database role")
    if not ca.is_file() or not password.is_file():
        raise ValueError("Missing Supabase CA or password file")
    secret = password.read_text(encoding="utf-8-sig").rstrip("\r\n")
    if not secret:
        raise ValueError("Database password cannot be empty")

    url = URL.create(
        "postgresql+psycopg",
        username=f"{role}.{ref}",
        password=secret,
        host=host,
        port=5432,
        database="postgres",
        query={"sslmode": "verify-full", "sslrootcert": str(ca)},
    )
    remote = create_engine(
        url,
        pool_pre_ping=True,
        pool_size=2,
        max_overflow=1,
        connect_args={"connect_timeout": 8},
        hide_parameters=True,
    )
    configure_schema(remote)
    return remote


engine = build_engine()


@contextmanager
def get_connection() -> Iterator[Connection]:
    """Yield a SQLAlchemy Core connection without starting an implicit write transaction."""
    with engine.connect() as conn:
        yield conn


@contextmanager
def transaction() -> Iterator[Connection]:
    """Yield a SQLAlchemy Core connection inside a committed/rolled-back transaction."""
    with engine.begin() as conn:
        yield conn
