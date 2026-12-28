"""The CLI is a trusted local pharmacist operation. Web requests can only read the index."""
import argparse
import json
import re
import sqlite3
from datetime import datetime, timezone
from uuid import uuid4

from app.rag.retriever import HybridRetriever
from app.rag.schemas import KnowledgeRecord, RagContext
from . import LOCAL
from .catalog import catalog, identity, fold, strength, words
from .model import REV, encoder

INDEX = LOCAL / "approved.sqlite"
TOPICS = {"usage": "Công dụng", "storage": "Bảo quản", "administration": "Cách dùng chung"}


def now():
    return datetime.now(timezone.utc).isoformat()


def compatible(row, draft, route):
    """Conservative allow-list. Unsupported presentations require new validation rules."""
    form = fold(row["form"])
    evidence = draft.get("evidence", "").lower()
    ingredient = set(words(draft["ingredient"]))
    active = set(words(re.split(r"[(]", row["ingredient"] or "")[0]))
    dose = strength(row["strength"])
    if not (ingredient and active == ingredient and re.fullmatch(r"\d+(?:\.\d+)?(?:mg|g|mcg)", dose)):
        return False
    strengths = re.findall(r"(?<![\d.])\d+(?:\.\d+)?\s*(?:mg|mcg|g)\b(?!\s*/)", evidence)
    if dose not in {strength(s) for s in strengths}:
        return False
    if route != "ORAL" or route not in (draft["routes"] or []):
        return False
    if form in {"vien nang", "vien nang cung", "vien nang mem"}:
        return bool(re.search(r"\bcapsules?\b", evidence))
    if form in {"vien nen", "vien nen bao phim", "vien nen bao duong"}:
        return bool(re.search(r"\btablets?\b", evidence))
    return False


def publish(row, draft, topic, route, reviewer):
    part = draft["sections"][topic]
    src = draft["source"]
    body = part["body_vi"].strip()
    if not body or not part["excerpt"].strip() or not reviewer.strip() or not route.strip():
        raise ValueError("Missing translation, source, route or reviewer")
    if not compatible(row, draft, route) or not src["source_url"].startswith("https://api.fda.gov/"):
        raise ValueError("Incompatible or unverified product, strength, form, route or source")
    record = KnowledgeRecord(
        chunk_id=str(uuid4()), document_id=draft["label_id"], medicine_code=row["sku"],
        medicine_name=row["name"], normalized_ingredient=draft["ingredient"],
        strength=row["strength"] or "", form=row["form"] or "", topic=topic,
        title=f"openFDA · {draft['ingredient']} · {route}", source_version=src["effective_date"],
        source_url=f"https://api.fda.gov/drug/label.json?search=id:{draft['label_id']}&limit=1",
        license=src["license"], body_vi=body, approved_at=now(),
        extra={"product": identity(row), "reviewer": reviewer, "route": route,
               "excerpt": part["excerpt"], "evidence": draft["evidence"]})
    vector = encoder().embed(f"{record.medicine_name} {TOPICS[topic]} {body}")
    with sqlite3.connect(INDEX) as db:
        db.execute("""CREATE TABLE IF NOT EXISTS approvals(
            id TEXT PRIMARY KEY, sku TEXT, topic TEXT, record TEXT, model TEXT, vector TEXT,
            withdrawn TEXT, withdrawn_by TEXT)""")
        db.execute("""UPDATE approvals SET withdrawn=?, withdrawn_by=?
                      WHERE sku=? AND topic=? AND withdrawn IS NULL
                      AND json_extract(record,'$.document_id')=?""",
                   (now(), reviewer, row["sku"], topic, record.document_id))
        db.execute("INSERT INTO approvals VALUES(?,?,?,?,?,?,NULL,NULL)",
                   (record.chunk_id, row["sku"], topic, record.model_dump_json(), REV, json.dumps(vector)))
    return record.chunk_id


def revoke(chunk_id, reviewer):
    if not reviewer.strip():
        raise ValueError("Missing reviewer")
    with sqlite3.connect(INDEX) as db:
        if not db.execute("UPDATE approvals SET withdrawn=?, withdrawn_by=? WHERE id=? AND withdrawn IS NULL",
                          (now(), reviewer, chunk_id)).rowcount:
            raise ValueError("No active record")


def lookup(row, topic, question):
    if not INDEX.is_file():
        return None
    with sqlite3.connect(INDEX.as_uri() + "?mode=ro", uri=True, timeout=1) as db:
        rows = db.execute("SELECT record,vector FROM approvals WHERE sku=? AND topic=? AND model=? AND withdrawn IS NULL",
                          (row["sku"], topic, REV)).fetchall()
        records, vectors = [], {}
        for data, vector in rows:
            r = KnowledgeRecord.model_validate_json(data)
            if (r.extra.get("product") == identity(row) and r.topic == topic and r.approved_at
                    and not r.withdrawn_at and r.body_vi and r.medicine_code == row["sku"]):
                records.append(r)
                vectors[r.chunk_id] = json.loads(vector)
        if not records:
            return None
        retriever = HybridRetriever(records, embedder=encoder(), vectors=vectors)
        query = f"{records[0].normalized_ingredient} {TOPICS[topic]} {question}"
        ranked, _ = retriever.retrieve(query, RagContext(), requested_topic=topic)
        for r, _ in ranked:
            if db.execute("SELECT 1 FROM approvals WHERE id=? AND withdrawn IS NULL", (r.chunk_id,)).fetchone():
                return dict(text=r.body_vi, title=r.title, version=r.source_version, url=r.source_url,
                            section=TOPICS[topic], id=r.chunk_id, label=r.document_id)
    return None


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("action", choices=["approve", "revoke"])
    parser.add_argument("id", help="MED-xxx or approval UUID")
    parser.add_argument("--reviewer", required=True)
    parser.add_argument("--sku")
    parser.add_argument("--topic", choices=TOPICS)
    parser.add_argument("--route")
    args = parser.parse_args()
    if args.action == "revoke":
        return revoke(args.id, args.reviewer)
    if not (args.sku and args.topic and args.route and args.id.startswith("MED-") and args.id[4:].isdigit()):
        parser.error("Specify MED-xxx, --sku, --topic and --route")
    row = next(r for r in catalog() if r["sku"] == args.sku)
    draft = json.loads((LOCAL / "drafts" / (args.id + ".json")).read_text("utf8"))
    print(identity(row), draft["source"], draft["label_names"], draft["routes"], draft["evidence"], draft["sections"][args.topic])
    if not compatible(row, draft, args.route):
        parser.error("Cannot verify ingredient, form, strength and route")
    if input("Dược sĩ đã xác minh quyền dùng, nguồn, hoạt chất, hàm lượng, dạng, đường dùng và bản dịch? Gõ DUYET: ") == "DUYET":
        print(publish(row, draft, args.topic, args.route, args.reviewer))


if __name__ == "__main__":
    main()
