"""FastAPI application entrypoint for VNMED24 v2."""
from fastapi import FastAPI

from app.api.auth import router as auth_router
from app.api.chat import router as chat_router
from app.api.internal_extraction import router as extraction_router
from app.api.internal_rag import router as rag_router
from app.api.knowledge import router as knowledge_router
from app.api.v1.router import v1_router
from app.core.exceptions import register_exception_handlers

app = FastAPI(title="VNMED24", version="2.0.0")
register_exception_handlers(app)
app.include_router(v1_router)
app.include_router(auth_router)
app.include_router(chat_router)
app.include_router(extraction_router)
app.include_router(rag_router)
app.include_router(knowledge_router)
