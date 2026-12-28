"""Load private, immutable review pages. No publication or embedding here."""
import json
import os
from pathlib import Path

from sqlalchemy import text

from app.core.db import engine
from app.dav import fold


def pages(folder, labels):
    files = sorted(folder.glob("*.json"))
    if len(files) != 1838:
        raise ValueError("Both complete volumes required")
    seen = set()
    versions = {}
    for f in files:
        item = json.loads(f.read_text(encoding="utf-8"))
        v, n = item["volume"], item["page"]
        if (v,n) in seen or not 1 <= n <= {1:890,2:948}[v]:
            raise ValueError("Invalid page manifest")
        seen.add((v,n))
        if versions.setdefault(v, item["sha256"]) != item["sha256"]:
            raise ValueError("Mixed versions")
        yield dict(ref=f"dtqg:2022:{v}:{n}", source="Dược thư Quốc gia Việt Nam",
                   version="2022", page=f"Quyển {v} · trang PDF {n}", volume=v, n=n,
                   original="\n\n".join(item["columns"]), heading=item["header"][:140],
                   fingerprint=item["sha256"], url=None)
    catalog = json.loads(labels.read_text(encoding="utf-8"))
    if catalog["status"] != "draft" or len(catalog["items"]) != 50:
        raise ValueError("Expected the reviewed input format")
    for item in catalog["items"]:
        source = item["sources"][0]
        if source["label"] != "openFDA Drug Label" or not source["source_url"].startswith("https://api.fda.gov/"):
            raise ValueError("Unexpected label source")
        for topic, section in item["sections"].items():
            yield dict(ref=f"fda:{item['code']}:{topic}", source=source["label"],
                       version=source["effective_date"], page=topic, volume=None, n=None,
                       original=section["source_excerpt"], heading=item["normalized_ingredient"],
                       fingerprint=source["external_id"], url=source["source_url"])


if __name__ == "__main__":
    if os.getenv("DB_TARGET", "local") != "local":
        raise RuntimeError("Local import only")
    with engine.begin() as db:
        for row in pages(Path("/private/ocr"), Path("/private/fda.json")):
            row["search"] = fold(row["heading"] + " " + row["original"])
            found = db.scalar(text("""
                INSERT INTO rag.drafts(ref,source_name,version,page_ref,volume,page_no,
                                       original,heading,fingerprint,source_url,search_key)
                VALUES (:ref,:source,:version,:page,:volume,:n,:original,:heading,:fingerprint,:url,:search)
                ON CONFLICT (ref) DO NOTHING RETURNING id
            """),row)
            if not found and not db.scalar(text("""
                SELECT id FROM rag.drafts WHERE ref=:ref AND fingerprint=:fingerprint
                  AND original=:original AND version=:version
            """),row):
                raise RuntimeError("Source changed. Use a new revision.")
        print(db.execute(text("SELECT source_name,count(*) FROM rag.drafts GROUP BY 1")).all())
