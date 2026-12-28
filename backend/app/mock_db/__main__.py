"""Run from the isolated Compose CLI. No database is required for validate."""
import argparse
import json
import os
import sys
from datetime import date
from pathlib import Path

import psycopg
from alembic import command
from alembic.config import Config

from . import catalog, check_target, guard
from .inventory import restock
from .seed import PROFILES, seed
from .verify import stats, verify


def connect():
    guard()
    return psycopg.connect(host=os.environ["POSTGRES_HOST"], user="vnmed24",
        password=os.environ["POSTGRES_PASSWORD"], dbname=os.environ["POSTGRES_DB"],
        connect_timeout=5, options="-c timezone=Asia/Ho_Chi_Minh")


def main():
    parser = argparse.ArgumentParser()
    commands = parser.add_subparsers(dest="cmd", required=True)
    for cmd in ("validate", "import-dav", "stats", "verify"):
        commands.add_parser(cmd)
    generate = commands.add_parser("seed")
    generate.add_argument("--profile", choices=PROFILES, default="demo")
    generate.add_argument("--as-of", type=date.fromisoformat, default=date(2026,12,24))
    generate.add_argument("--seed", type=int, default=42)
    add = commands.add_parser("restock")
    add.add_argument("--sku", required=True)
    add.add_argument("--quantity", type=int, required=True)
    add.add_argument("--request-id", required=True)
    args = parser.parse_args()
    if args.cmd == "validate":
        return catalog.load()[0]
    guard()
    if args.cmd in ("seed", "import-dav"):
        data = catalog.load()
        command.upgrade(Config(str(Path(__file__).resolve().parents[2] / "mock.ini")), "head")
    with connect() as db:
        check_target(db.execute("SELECT current_database()").fetchone()[0])
        db.execute("SELECT pg_advisory_xact_lock(200024)")
        if args.cmd in ("seed", "import-dav"):
            run = catalog.store(db, data)
            if args.cmd == "import-dav":
                return data[0]
            created = seed(db, run, args.profile, args.seed, args.as_of)
            return dict(created=created, **verify(db))
        if args.cmd == "restock":
            result = restock(db, args.sku, args.quantity, args.request_id)
            verify(db)
            return result
        return stats(db) if args.cmd == "stats" else verify(db)


if __name__ == "__main__":
    try:
        print(json.dumps(main(), ensure_ascii=False, default=str, indent=2))
    except (ValueError, OSError, psycopg.Error) as exc:
        sys.exit(f"Mock DB: {exc}")
