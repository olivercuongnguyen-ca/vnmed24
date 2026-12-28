"""Insert synthetic records only. Existing rows are never updated."""
import json
import os
from pathlib import Path

from sqlalchemy import text

from app.core.db import engine

ROOT = Path(os.getenv("VNMED_ROOT", Path(__file__).resolve().parents[1]))


def seed():
    accounts = json.loads((ROOT / "fixtures/accounts.json").read_text(encoding="utf-8"))
    source = "knowledge/metadata/demo.json"
    documents = json.loads((ROOT / source).read_text(encoding="utf-8"))
    with engine.begin() as db:
        for email, role in accounts:
            db.execute(text("""
                INSERT INTO users(email,role) VALUES (:email,:role)
                ON CONFLICT (email) DO NOTHING
            """), {"email": email, "role": role})
        for item in documents:
            db.execute(text("""
                INSERT INTO medicines(code,name,strength,form,unit)
                VALUES (:code,:name,:strength,:form,:unit)
                ON CONFLICT (code) DO NOTHING
            """), item)
            doc = db.scalar(text("""
                INSERT INTO knowledge_documents(medicine_id,title,source,version)
                SELECT id,:title,:source,:version FROM medicines WHERE code=:code
                ON CONFLICT (medicine_id,source,version) DO NOTHING
                RETURNING id
            """), {**item, "source": source})
            if doc is not None:
                for topic, body in item["sections"].items():
                    db.execute(text("""
                        INSERT INTO knowledge_chunks(document_id,topic,body)
                        VALUES (:doc,:topic,:body)
                    """), {"doc": doc, "topic": topic, "body": body})


if __name__ == "__main__":
    seed()
