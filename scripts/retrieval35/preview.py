"""Loopback-only inspection UI. Does not expose source text or call a generator."""
import json
from pathlib import Path
from fastapi import FastAPI, HTTPException
from fastapi.responses import FileResponse
from sqlalchemy import text
from starlette.middleware.trustedhost import TrustedHostMiddleware

from app.core.db import engine
from app.schemas.chat import DrugQARequest
from app.services.ai import rag

ROOT = Path(__file__).parent
app = FastAPI(docs_url=None, redoc_url=None, openapi_url=None)
app.add_middleware(TrustedHostMiddleware, allowed_hosts=["localhost","127.0.0.1"])

with engine.connect() as db:
    if db.scalar(text("select current_database()")) != "retrieval35" or db.scalar(text("SHOW transaction_read_only")) != "on":
        raise RuntimeError("Expected isolated read-only fixture database")
    stamp = db.scalar(text("select captured_at from rag.snapshot")).isoformat()


@app.get("/")
def page():
    return FileResponse(ROOT / "index.html")


@app.get("/results")
def results():
    data = json.loads((ROOT / "results.json").read_text())
    if stamp != data["snapshot"]:
        raise HTTPException(409,"Cần đo lại trên bản chụp mới.")
    return data


@app.post("/inspect")
def inspect(payload: DrugQARequest):
    plan = rag.LocalRag().prepare(rag.DrugQAInput(**payload.model_dump()))
    if not isinstance(plan, rag.Prepared):
        return {"status":plan.outcome,"message":plan.answer,"rows":[]}
    context = plan.context
    if not rag.active(context,external=True):
        return {"status":"NO_EVIDENCE","message":"Nguồn chưa đủ quyền sử dụng.","rows":[]}
    return {"status":"CONTEXT","message":plan.ingredient+" · "+plan.intent,
            "subject":plan.ingredient,"topic":"definition" if plan.brief else context[0]["topic"],
            "rows":[{"id":r["chunk_id"],"title":r["section_title"],"page":r["page_ref"],
                     "part":r["part"],"chosen":r in context} for r in plan.top5]}
