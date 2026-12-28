"""Pydantic contracts aligned with specs/001-prescription-oms/contracts/oms.md (AI-02..AI-05)."""
from __future__ import annotations

from enum import Enum
from typing import Any, Optional
from uuid import UUID

from pydantic import BaseModel, Field, field_validator


class RagStatus(str, Enum):
    ANSWERED = "ANSWERED"
    NEED_CLARIFICATION = "NEED_CLARIFICATION"
    REFUSED = "REFUSED"
    ERROR = "ERROR"


class RagMode(str, Enum):
    GENERAL_QUERY = "GENERAL_QUERY"
    VERIFIED_PRESCRIPTION = "VERIFIED_PRESCRIPTION"


class RagMedicationContext(BaseModel):
    drug_id: Optional[str] = None
    drug_name: str = Field(min_length=1, max_length=255)
    strength: Optional[str] = None
    dosage_form: Optional[str] = None


class RagContext(BaseModel):
    mode: RagMode = RagMode.GENERAL_QUERY
    medications: list[RagMedicationContext] = Field(default_factory=list)
    prescription_verified: bool = True


class ChatQueryRequest(BaseModel):
    model_config = {"extra":"forbid"}
    request_id: UUID
    question: str = Field(min_length=1, max_length=2000)
    language: str = Field(default="vi", max_length=16)
    prescription_id: Optional[int] = Field(default=None, gt=0)

    @field_validator("question")
    @classmethod
    def question_not_blank(cls, v: str) -> str:
        s = v.strip()
        if not s:
            raise ValueError("question must not be blank")
        return s


class RagQueryRequest(BaseModel):
    request_id: UUID
    question: str = Field(min_length=1, max_length=2000)
    language: str = Field(default="vi", max_length=16)
    context: RagContext = Field(default_factory=RagContext)

    @field_validator("question")
    @classmethod
    def question_not_blank(cls, v: str) -> str:
        s = v.strip()
        if not s:
            raise ValueError("question must not be blank")
        return s


class Citation(BaseModel):
    citation_id: str
    source_id: str
    title: str
    source_version: str
    section: Optional[str] = None
    page: Optional[str] = None
    source_url: Optional[str] = None
    license: Optional[str] = None
    excerpt: Optional[str] = None


class RagMetadata(BaseModel):
    rag_version: str
    knowledge_base_version: str
    embedding_model: Optional[str] = None


class RagError(BaseModel):
    code: str
    message: str
    retryable: bool = False


class RagResponse(BaseModel):
    request_id: UUID
    status: RagStatus
    answer: Optional[str] = None
    citations: list[Citation] = Field(default_factory=list)
    reason_code: Optional[str] = None
    processing_time_ms: int = Field(ge=0)
    metadata: Optional[RagMetadata] = None
    error: Optional[RagError] = None


class KnowledgeRecord(BaseModel):
    """Normalized approved chunk record consumed by HybridRetriever."""

    chunk_id: str
    document_id: str
    medicine_code: str
    medicine_name: str
    normalized_ingredient: str
    strength: str = ""
    form: str = ""
    topic: str  # "usage" | "storage"
    title: str
    source_version: str
    source_url: Optional[str] = None
    license: Optional[str] = None
    body_vi: str = ""
    source_excerpt: str = ""
    approved_at: Optional[str] = None
    withdrawn_at: Optional[str] = None
    is_otc: Optional[bool] = None
    extra: dict[str, Any] = Field(default_factory=dict)
