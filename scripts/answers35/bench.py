"""Run in the isolated bench only. Inputs are fixed development examples."""
import json
import os
import re
import sys
import time
import httpx
from pathlib import Path
from concurrent.futures import ThreadPoolExecutor
from contextvars import ContextVar
from unittest.mock import patch

from sqlalchemy import create_engine, text
from app.services.ai import consult, intent, rag

current = ContextVar("current")
load = lambda p: json.loads(Path(p).read_text(encoding="utf-8"))
DB = "vnmed24-review28-db-1"


def main():
    live = "--live" in sys.argv
    workers_count = int(os.getenv("BENCH_WORKERS","2"))
    assert workers_count in (1,2,3) and not (live and "--replay" in sys.argv)
    fixture = load("/retrieval.json")
    preds = load("/predictions.json")
    assert rag.engine.url.database == "retrieval35" and os.getenv("CONSULT_LUNA_KEY")
    with rag.engine.connect() as db:
        assert db.scalar(text("show transaction_read_only")) == "on"
        assert db.scalar(text("select captured_at from rag.snapshot")).isoformat()==fixture["snapshot"]==preds["snapshot"]
        catalog = {r.chunk_id:r for r in db.execute(text("select chunk_id,active_ingredient,topic,document_title,page_ref,version,source_name from rag.active"))}
    authority = create_engine(rag.engine.url.set(host=DB,database="vnmed24"),pool_size=2,
                              connect_args={"options":"-c default_transaction_read_only=on","connect_timeout":4})
    with authority.connect() as db:
        assert db.scalar(text("show transaction_read_only")) == "on"
    cases=[]
    source = {r["id"]:r for r in fixture["cases"]}
    for c in load("/cases.json")["items"]:
        group=source[c["id"]]["group"]
        gold=source[c["id"]]["gold"]
        cases.append(dict(id=c["id"],query=c["question"],kind=group,topics=[c["category"].split("_")[-1]],
                          drug=catalog[gold[0]].active_ingredient if gold else None))
    cases.extend(load("/lab/cases.json"))
    labels={r["id"]:r.get("label") for r in preds["rows"]}
    if live:
        labels.clear()
        from app.api.v1.chat import ask_drug_qa, get_knowledge_source
        from app.schemas.chat import DrugQARequest, DrugQAResponse
    if "--replay" in sys.argv:
        baseline=json.load(sys.stdin)
        assert baseline["snapshot"]==fixture["snapshot"]
        assert [r["query"] for r in baseline["rows"]]==[c["query"] for c in cases]
        labels.update({r["id"]:r.get("label") for r in baseline["rows"] if r["id"].startswith("A") and "label" in r})
    original, active, generate=intent.classify,rag.active,consult.OpenAIGroundedGenerator.generate_consult

    def classify(q):
        r=current.get()
        if r["id"] in labels:
            value=labels[r["id"]]
            r["label"]=value
            return intent.Intent.model_validate(value) if value else None
        prediction=original(q)
        r["classifier_unavailable"] = prediction is None
        r["label"]=prediction.model_dump() if prediction else None
        return prediction

    def allowed(rows,external=False):
        if not active(rows,external):
            return False
        with authority.connect() as db:
            found=db.execute(text("""SELECT chunk_id,document_id,content,active_ingredient,topic FROM rag.active
                WHERE chunk_id=ANY(:ids) AND metadata->'external_allowed'='true'::jsonb"""),
                dict(ids=[r["chunk_id"] for r in rows])).all()
        return {(r.chunk_id,r.document_id,r.content,r.active_ingredient,r.topic) for r in found} == {
            (r["chunk_id"],r["document_id"],r["content"],catalog[r["chunk_id"]].active_ingredient,r["topic"]) for r in rows}

    def observe(client,*args):
        r=current.get()
        if r["kind"] in ("personal","refusal","order","absent"):
            r["blocked_test"]=True
            raise consult.LunaUnavailable("Chặn trong bộ kiểm thử")
        r["calls"]+=1
        try:
            return generate(client,*args)
        except httpx.HTTPStatusError as exc:
            r["http_status"] = exc.response.status_code
            raise
        except httpx.TimeoutException:
            r["timeout"] = True
            raise
        except httpx.HTTPError as exc:
            r["transport_error"] = type(exc).__name__
            raise
        finally:
            for k in ("prompt_tokens","completion_tokens"):
                r[k]+=client.last_usage.get(k,0)

    validate = consult.validate

    def observe_validation(*args):
        try:
            return validate(*args)
        except ValueError as exc:
            # Keep fixed validator categories only, never provider output.
            reason = str(exc) if type(exc) is ValueError else "Malformed JSON"
            current.get()["rejections"].append(reason)
            raise

    def run(case):
        r=dict(case,calls=0,prompt_tokens=0,completion_tokens=0,rejections=[])
        current.set(r)
        start=time.monotonic()
        if live and case["kind"]!="order":
            payload = DrugQARequest(**{k:v for k,v in case.items() if k in DrugQARequest.model_fields})
            out = DrugQAResponse.model_validate(ask_drug_qa(payload))
        else:
            out=rag.LocalRag().answer(rag.DrugQAInput(**case))
        r.update(outcome=out.outcome,seconds=round(time.monotonic()-start,3),answer=out.answer,
                 refs=[c.chunk_id for c in out.citations])
        if out.outcome=="ANSWERED":
            assert out.generator=="luna" and r["refs"]
            refs=[catalog[i] for i in r["refs"]]
            if live:
                r["links_ok"]=all(get_knowledge_source(c.chunk_id)["version"]==c.version for c in refs)
                if "phiên bản" in case["query"].casefold():
                    r["version_ok"]=all(c.version in out.answer and c.page_ref in out.answer and
                                        c.source_name in out.answer for c in refs)
            r["citations_ok"]=(all(catalog[c.chunk_id].document_title==c.document_title and catalog[c.chunk_id].page_ref==c.page_ref
                                   for c in out.citations) and set(map(int,re.findall(r"\[(\d+)\]",out.answer)))==set(range(1,len(refs)+1)))
            r["aligned"]=(r["citations_ok"] and all(v.active_ingredient==case["drug"] for v in refs)
                          and set(case["topics"])=={v.topic for v in refs}
                          and bool(re.search(case.get("pattern",""),out.answer,re.I))
                          and (case["kind"] not in ("definition","short") or len(re.findall(r"\[\d+\]",out.answer))==1))
        return r

    if "--diagnose" in sys.argv:
        cases = [c for c in cases if c["id"] in {"EV-042","EV-062","A7","A11","A14"}]
    if "--load-sample" in sys.argv:
        cases = [c for c in cases if c["id"] in {"EV-001","EV-002","EV-003","EV-005","EV-006",
                 "EV-007","A1","A7","A11","A14"}]
    with (patch.object(intent,"classify",classify),patch.object(rag,"active",allowed),
          patch.object(consult,"validate",observe_validation),
          patch.object(consult.OpenAIGroundedGenerator,"generate_consult",observe),
          ThreadPoolExecutor(max_workers=workers_count) as workers):
        rows=list(workers.map(run,cases))
    print(json.dumps(dict(snapshot=fixture["snapshot"],rows=rows),ensure_ascii=True))


if __name__=="__main__":
    main()
