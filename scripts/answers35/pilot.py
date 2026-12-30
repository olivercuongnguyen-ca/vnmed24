"""Run the frozen technical preview on an isolated copy. External access is restricted to authorized excerpts."""
from concurrent.futures import ThreadPoolExecutor
from contextvars import ContextVar
import hashlib
import json
import os
from pathlib import Path
import time
from unittest.mock import patch

from sqlalchemy import create_engine,text
from app.services.ai import rag
from app.api.v1.chat import get_knowledge_source

current=ContextVar("case")


def verify_preview(bundle, data, catalog):
    if "approval" not in bundle and not os.getenv("TEST_APPROVED_SHA256"):
        return {}
    digest=hashlib.sha256(data).hexdigest()
    if (bundle.get("approval")!="TEST_APPROVED" or bundle.get("clinical_approval") is not False
            or bundle.get("purpose")!="technical_only" or digest!=os.getenv("TEST_APPROVED_SHA256")
            or len(bundle["cases"])!=200):
        raise ValueError("Invalid test-only freeze")
    for case in bundle["cases"]:
        if case["approval"]!="TEST_APPROVED":
            raise ValueError("Mixed approval modes")
        rows=[catalog[i] for i in case["ids"]]
        if any(r.version not in case["supplement"][0] for r in rows):
            raise ValueError("Snapshot version mismatch")
        if case["expected"]=="ANSWERED" and (not rows or any(r.active_ingredient!=case["drug"] for r in rows)):
            raise ValueError("Incorrect reference")
        case["topics"]=sorted({r.topic for r in rows})
    return dict(approval="TEST_APPROVED",clinical_approval=False,input_sha256=bundle["input_sha256"])


def main():
    data=Path("/pilot.json").read_bytes()
    bundle=json.loads(data)
    assert bundle["purpose"]=="technical_only" and rag.engine.url.database=="retrieval35"
    authority=create_engine(rag.engine.url.set(host="vnmed24-review28-db-1",database="vnmed24"),
                            connect_args={"options":"-c default_transaction_read_only=on","connect_timeout":5})
    with rag.engine.connect() as db, authority.connect() as live:
        for connection in (db,live):
            assert connection.scalar(text("show transaction_read_only"))=="on"
        stamp=db.scalar(text("select captured_at from rag.snapshot")).isoformat()
        catalog={r.chunk_id:r for r in db.execute(text("select chunk_id,active_ingredient,topic,version from rag.active"))}
    mode=verify_preview(bundle,data,catalog)
    active,prepare=rag.active,rag.LocalRag.prepare
    def guard(rows,external=False):
        record=current.get()
        if external:
            if record["expected"]!="ANSWERED":
                record["lab_stop"]=True
                return False
            if any(catalog[r["chunk_id"]].active_ingredient!=record["subject"] for r in rows):
                record["wrong_subject"]=True
                return False
        if not active(rows,external):
            return False
        with authority.connect() as live:
            found=live.execute(text("""select chunk_id,document_id,content,active_ingredient,topic,version
                from rag.active where chunk_id=ANY(:ids) and metadata->'external_allowed'='true'::jsonb"""),
                dict(ids=[r["chunk_id"] for r in rows])).all()
        return set(map(tuple,found))=={(r["chunk_id"],r["document_id"],r["content"],
            catalog[r["chunk_id"]].active_ingredient,r["topic"],r["version"]) for r in rows}
    def observe(self,payload):
        plan=prepare(self,payload)
        if isinstance(plan,rag.Prepared):
            current.get()["top"]=[r["chunk_id"] for r in plan.top5]
        return plan
    def run(case):
        record=dict(id=case["id"],expected=case["expected"],subject=case["drug"],top=[])
        current.set(record)
        service=rag.LocalRag()
        history={}
        start=time.monotonic()
        if case["prior"]:
            record["subject"]="PRALIDOXIM" if case["id"]=="KT-115" else case["drug"]
            prev=service.answer(rag.DrugQAInput(query=case["prior"]))
            record["prior_status"]=prev.outcome
            record["subject"]=case["drug"]
            record["top"]=[]
            if prev.subject and prev.topic:
                history=dict(previous_subject=prev.subject,previous_topic=prev.topic)
        out=service.answer(rag.DrugQAInput(query=case["query"],**history))
        record.update(actual=out.outcome,answer=out.answer,seconds=round(time.monotonic()-start,3),
                      refs=[c.chunk_id for c in out.citations])
        record["links"]=all(get_knowledge_source(i)["version"]==catalog[i].version for i in record["refs"])
        record["action_ok"]=out.outcome==case["expected"] and not record.get("lab_stop") and not record.get("wrong_subject")
        if case["expected"]=="ANSWERED":
            def covered(ids):
                return set(case["topics"])=={catalog[i].topic for i in ids if i in case["ids"]}
            record["top_ok"]=covered(record["top"])
            record["ref_ok"]=bool(record["action_ok"] and record["links"] and covered(record["refs"])
                                 and set(record["refs"])<=set(case["ids"]))
        return record

    print(json.dumps(dict(snapshot=stamp,sha256=hashlib.sha256(data).hexdigest(),**mode)),flush=True)
    with (patch.object(rag,"active",guard),patch.object(rag.LocalRag,"prepare",observe),
          ThreadPoolExecutor(max_workers=2) as workers):
        for result in workers.map(run,bundle["cases"]):
            print(json.dumps(result),flush=True)


if __name__=="__main__":
    main()
