"""Health check endpoint verifying database connectivity and local storage."""
from tempfile import NamedTemporaryFile

from fastapi import APIRouter, HTTPException
from sqlalchemy import text
from sqlalchemy.exc import SQLAlchemyError

from app.core.config import get_settings
from app.core.db import get_connection
from app.schemas.common import HealthResponse

router = APIRouter(tags=["health"])


@router.get("/health", response_model=HealthResponse)
def health() -> HealthResponse:
    storage_dir = get_settings().image_dir
    try:
        with get_connection() as db:
            stats = db.execute(
                text("""
                    SELECT (SELECT count(*) FROM medicines) AS medicines,
                           (SELECT count(*) FROM knowledge_documents) AS documents,
                           (SELECT count(*) FROM knowledge_chunks) AS chunks
                """)
            ).mappings().one()
        with NamedTemporaryFile(dir=storage_dir):
            pass
    except (SQLAlchemyError, OSError):
        raise HTTPException(503, "Không thể truy cập cơ sở dữ liệu hoặc vùng ảnh") from None
    return HealthResponse(database=True, storage=True, **stats)
