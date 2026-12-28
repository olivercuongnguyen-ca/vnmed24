"""Explicit administrative task. Credentials are generated once outside the repository."""
from pathlib import Path
import json
import secrets
from sqlalchemy import text
from alembic import command
from alembic.config import Config
from app.core.db import engine
from app.api.auth import password_hash
from app.import_knowledge import import_catalog
from app.seed_demo import seed


def setup():
    with engine.connect() as db:
        if db.dialect.name != "postgresql":
            raise RuntimeError("Expected PostgreSQL")
        import os
        if os.getenv("DB_TARGET")=="supabase" and db.scalar(text("select current_schema()"))!="vnmed24":
            raise RuntimeError("Wrong schema")
    command.upgrade(Config("alembic.ini"),"head")
    seed()
    for email,role in json.loads(Path("fixtures/accounts.json").read_text()):
        path=Path("/credentials") / (email+".txt")
        if not path.exists():
            with path.open("x") as file:
                file.write(secrets.token_urlsafe(24))
        password=path.read_text().strip()
        if len(password)<20:
            raise ValueError("Invalid bootstrap password")
        with engine.begin() as db:
            db.execute(text("UPDATE users SET password_hash=:p WHERE email=:e AND role=:r AND password_hash IS NULL"),
                       dict(e=email,r=role,p=password_hash(password)))
    catalog=Path("knowledge/processed/rag_catalog_draft.json")
    items=json.loads(catalog.read_text(encoding="utf8"))["items"]
    for offset in range(0,len(items),10):
        batch=items[offset:offset+10]
        for item in batch:
            item["code"]="KB-"+item["code"]
        print(offset,import_catalog(catalog,items=batch),flush=True)


if __name__=="__main__":
    setup()
