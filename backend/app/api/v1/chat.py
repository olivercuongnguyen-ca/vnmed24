"""Consultation never receives an order context or calls the order system."""
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy import text

from app.api.deps import require_role
from app.core.db import engine
from app.schemas.chat import DrugQARequest, DrugQAResponse, KnowledgeChunkSourceRead
from app.services.ai.contracts import DrugQAInput
from app.services.ai.factory import get_drug_qa_engine

router = APIRouter(prefix="/chat", tags=["chat"], dependencies=[Depends(require_role("BUYER","PHARMACIST"))])


@router.post("/drug-qa", response_model=DrugQAResponse)
def ask_drug_qa(payload: DrugQARequest):
    if payload.order_id is not None or payload.order_drug_names:
        raise HTTPException(422, "Chỉ nhận câu hỏi tư vấn độc lập.")
    return get_drug_qa_engine(provider="local").answer(DrugQAInput(**payload.model_dump())).model_dump()


@router.get("/sources/{chunkId}", response_model=KnowledgeChunkSourceRead)
def get_knowledge_source(chunkId: int):
    with engine.connect() as db:
        row = db.execute(text("""
            SELECT chunk_id,document_id,document_title,active_ingredient,source_name,
                   version,section_title,page_ref,content,metadata - 'search' - 'spans' - 'monograph' - 'section' AS metadata
            FROM rag.active WHERE chunk_id=:id
        """),{"id":chunkId}).mappings().first()
    if not row:
        raise HTTPException(404,"Nguồn chưa duyệt hoặc đã thu hồi.")
    return row
