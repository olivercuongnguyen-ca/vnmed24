import os
from pathlib import Path
from tempfile import NamedTemporaryFile

from fastapi import FastAPI, HTTPException
from sqlalchemy import text
from sqlalchemy.exc import SQLAlchemyError

from app.api.chat import router as chat_router
from app.api.internal_extraction import router as internal_extraction_router
from app.api.internal_rag import router as internal_rag_router
from app.api.medicines import router as medicines_router
from app.api.v1.router import v1_router
from app.core.db import engine
from app.api import auth, oms, knowledge
from app.core.ai import call
from app.core.exceptions import register_exception_handlers

app = FastAPI(title="VNMED24", version="0.1.0")
register_exception_handlers(app)
app.include_router(internal_rag_router)
app.include_router(internal_extraction_router)
app.include_router(chat_router)
app.include_router(v1_router)
for module in (auth,oms,knowledge):
    app.include_router(module.router)


@app.get("/api/v1/health/ai")
def ai_health():
    try:
        state=call("ready",timeout=5)
    except Exception:
        state=dict(vlm=False,embedding=False)
    with engine.connect() as db:
        count=db.scalar(text("""SELECT count(*) FROM knowledge_documents
            WHERE approved_at IS NOT NULL AND withdrawn_at IS NULL AND dav_id IS NOT NULL"""))
    return dict(**state,approved=count,generator=os.getenv("RAG_GENERATOR_MODE","extractive"))


app.include_router(medicines_router)
STORAGE = Path(os.getenv("IMAGE_DIR", "/storage/prescriptions"))


@app.get("/api/v1/health")
def health():
    try:
        with engine.connect() as db:
            stats = db.execute(text("""
                SELECT (SELECT count(*) FROM medicines) AS medicines,
                       (SELECT count(*) FROM knowledge_documents) AS documents,
                       (SELECT count(*) FROM knowledge_chunks) AS chunks
            """)).mappings().one()
        with NamedTemporaryFile(dir=STORAGE):
            pass
    except (SQLAlchemyError, OSError):
        raise HTTPException(503, "Không thể truy cập cơ sở dữ liệu hoặc vùng ảnh") from None
    return {"database": True, "storage": True, **stats}
