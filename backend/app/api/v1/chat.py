"""RAG drug Q&A chat route stubs (501 Not Implemented)."""
from fastapi import APIRouter, Depends, HTTPException

from app.api.deps import get_current_user
from app.schemas.chat import DrugQARequest, DrugQAResponse, KnowledgeChunkSourceRead
from app.schemas.session import UserRead

router = APIRouter(prefix="/chat", tags=["chat"])


def _not_implemented() -> None:
    raise HTTPException(status_code=501, detail="Not Implemented")


@router.post("/drug-qa", response_model=DrugQAResponse)
def ask_drug_qa(
    payload: DrugQARequest,
    _: UserRead = Depends(get_current_user),
) -> DrugQAResponse:
    _not_implemented()


@router.get("/sources/{chunkId}", response_model=KnowledgeChunkSourceRead)
def get_knowledge_source(
    chunkId: int,
    _: UserRead = Depends(get_current_user),
) -> KnowledgeChunkSourceRead:
    _not_implemented()
