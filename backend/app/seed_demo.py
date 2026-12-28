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
            username = email.split("@")[0]
            display_name = {
                "buyer_a": "Khách A",
                "buyer_b": "Khách B",
                "pharmacist": "Dược sĩ",
                "shipper": "Giao hàng",
            }.get(username, username)
            db.execute(text("""
                INSERT INTO users(username,display_name,email,role)
                VALUES (:username,:display_name,:email,:role)
                ON CONFLICT DO NOTHING
            """), {"email": email, "username": username,
                  "display_name": display_name, "role": role})
        db.execute(text("""
            INSERT INTO partners(name,phone,address,district,lat,lng)
            VALUES ('Đại lý mẫu','0900000000','Địa chỉ giả lập','Quận mẫu',0,0)
            ON CONFLICT (name) DO NOTHING
        """))
        for item in documents:
            db.execute(text("""
                INSERT INTO medicines(code,name,strength,form,unit,brand_name,active_ingredient,
                                      dosage_form,listed_price,cost_price,stock_quantity)
                VALUES (:code,:name,:strength,:form,:unit,:name,:name,:form,5000,3000,50)
                ON CONFLICT (code) DO NOTHING
            """), item)
            doc = db.scalar(text("""
                INSERT INTO knowledge_documents(medicine_id,title,active_ingredient,source_name,source,version)
                SELECT id,:title,:name,:source,:source,:version FROM medicines WHERE code=:code
                ON CONFLICT DO NOTHING
                RETURNING id
            """), {**item, "source": source})
            if doc is not None:
                for index, (topic, body) in enumerate(item["sections"].items()):
                    db.execute(text("""
                        INSERT INTO knowledge_chunks(document_id,chunk_index,section_title,content,
                                                     topic,body,metadata)
                        VALUES (:doc,:idx,:topic,:body,:topic,:body,'{}'::jsonb)
                    """), {"doc": doc, "idx": index, "topic": topic, "body": body})


if __name__ == "__main__":
    seed()
