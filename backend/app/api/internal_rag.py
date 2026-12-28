"""Internal RAG endpoints (AI-03, AI-04, AI-05) protected by X-Service-Token."""
from __future__ import annotations

import hmac
import os
from typing import Optional

from fastapi import APIRouter, Depends, Header, HTTPException, Response
from sqlalchemy import text
from sqlalchemy.exc import SQLAlchemyError

from app.core.db import engine
from app.core.ai import service_token, LocalEncoder
from app.rag.reviewed import ReviewedRetriever, OptionalGenerator
from app.demo.catalog import fold
from app.demo.dav_terms import SYNONYMS
from app.rag.generator import GroundedExtractiveGenerator, OpenAIGroundedGenerator
from app.rag.retriever import HybridRetriever
from app.rag.schemas import KnowledgeRecord, RagQueryRequest, RagResponse
from app.rag.service import DEFAULT_KB_VERSION, HybridRagService, RAG_VERSION

router = APIRouter(prefix="/internal/v1", tags=["internal-rag"])


def verify_service_token(x_service_token: Optional[str] = Header(default=None)):
    expected = service_token()
    if not expected or not x_service_token or not hmac.compare_digest(x_service_token, expected):
        raise HTTPException(status_code=401, detail="Invalid or missing service token")


def load_approved_records_from_db() -> list[KnowledgeRecord]:
    """Load only approved, non-withdrawn knowledge chunks (BR-05)."""
    sql = text("""
        SELECT
            c.id::text AS chunk_id,
            d.id::text AS document_id,
            m.code AS medicine_code,
            m.name AS medicine_name,
            d.normalized_ingredient, e.embedding_json AS vector,
            m.strength AS strength,
            m.form AS form,
            c.topic AS topic,
            d.title AS title,
            d.version AS source_version,
            d.source_url AS source_url,
            d.license AS license,
            c.body AS body_vi,
            coalesce(c.source_excerpt, '') AS source_excerpt,
            d.approved_at::text AS approved_at,
            d.withdrawn_at::text AS withdrawn_at
        FROM knowledge_chunks c
        JOIN knowledge_documents d ON d.id = c.document_id
        JOIN dav_catalog m ON m.id = d.dav_id
        JOIN knowledge_embeddings e ON e.chunk_id=c.id AND e.model_name=:model AND e.dimensions=1024
        WHERE d.approved_at IS NOT NULL
          AND d.withdrawn_at IS NULL AND d.license IS NOT NULL AND d.source_url IS NOT NULL AND trim(c.body)<>''
    """)
    with engine.connect() as db:
        rows = db.execute(sql,dict(model=LocalEncoder.model_name)).mappings().all()
    records=[]
    for r in rows:
        item=dict(r)
        item["extra"]={"vector":item.pop("vector")}
        label=fold(item["normalized_ingredient"])
        item["normalized_ingredient"]=SYNONYMS.get(label,label)
        records.append(KnowledgeRecord(**item))
    return records


def write_rag_audit(entry: dict):
    try:
        with engine.begin() as db:
            db.execute(
                text("""
                    INSERT INTO rag_audit_logs(
                        request_id, mode, status, reason_code,
                        rag_version, knowledge_base_version, processing_time_ms
                    )
                    VALUES (
                        :request_id, :mode, :status, :reason_code,
                        :rag_version, :knowledge_base_version, :processing_time_ms
                    )
                """),
                entry,
            )
    except SQLAlchemyError:
        # Audit failure must not crash OMS or expose internal details.
        pass


def get_answer_generator():
    """Default to zero-cost GroundedExtractiveGenerator; allow opting into OpenAI via env."""
    mode = os.getenv("RAG_GENERATOR_MODE", "extractive").strip().lower()
    if mode == "openai":
        return OpenAIGroundedGenerator()
    return GroundedExtractiveGenerator()


def get_rag_service() -> HybridRagService:
    records = load_approved_records_from_db()
    retriever = ReviewedRetriever(records=records,embedder=LocalEncoder(),aliases=SYNONYMS,
                                  vectors={r.chunk_id:r.extra["vector"] for r in records})
    return HybridRagService(
        retriever=retriever,
        generator=OptionalGenerator(),
        kb_version=DEFAULT_KB_VERSION,
        audit_sink=write_rag_audit,
    )


@router.get("/health", dependencies=[Depends(verify_service_token)])
def internal_health():
    return {"status": "ok", "rag_version": RAG_VERSION}


@router.get("/metadata", dependencies=[Depends(verify_service_token)])
def internal_metadata():
    approved_docs = 0
    try:
        with engine.connect() as db:
            approved_docs = db.scalar(
                text("SELECT count(*) FROM knowledge_documents WHERE approved_at IS NOT NULL AND withdrawn_at IS NULL")
            ) or 0
    except SQLAlchemyError:
        pass
    return {
        "rag_version": RAG_VERSION,
        "knowledge_base_version": DEFAULT_KB_VERSION,
        "embedding_model": "BAAI/bge-m3 (optional, lazy)",
        "approved_documents": approved_docs,
    }


@router.post("/rag/query", response_model=RagResponse, dependencies=[Depends(verify_service_token)])
def internal_rag_query(
    payload: RagQueryRequest,
    response: Response,
    x_request_id: Optional[str] = Header(default=None),
    service: HybridRagService = Depends(get_rag_service),
):
    req_id = x_request_id or str(payload.request_id)
    response.headers["X-Request-ID"] = req_id
    return service.answer(payload)
