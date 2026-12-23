import os
from pathlib import Path
from tempfile import NamedTemporaryFile

from fastapi import FastAPI, HTTPException
from sqlalchemy import text
from sqlalchemy.exc import SQLAlchemyError

from app.core.db import engine

app = FastAPI(title="VNMED24", version="0.1.0")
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
