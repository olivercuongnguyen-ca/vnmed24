"""Drug QA chat and knowledge source citation schemas."""
from typing import Any, Literal

from pydantic import BaseModel, Field

DrugQAOutcome = Literal["ANSWERED", "NO_EVIDENCE", "REFER_PHARMACIST"]


class DrugQARequest(BaseModel):
    previous_focus: list[str] = Field(default_factory=list,max_length=8)
    confirmed_ingredient: str | None = Field(None,max_length=250)
    pending_topic: Literal["definition","usage","administration","effects","contra","storage","warnings"] | None = None
    model_config = {"extra":"forbid", "str_strip_whitespace":True}
    query: str = Field(..., min_length=1, max_length=1000)
    previous_subject: str | None = Field(None, max_length=250)
    previous_topic: Literal["definition","usage","administration","effects","contra","storage","warnings"] | None = None
    order_id: str | None = None
    order_drug_names: list[str] = Field(default_factory=list)


class DrugQACitationRead(BaseModel):
    chunk_id: int
    document_title: str
    section_title: str
    page_ref: str | None = None
    similarity_score: float


class DrugQAResponse(BaseModel):
    focus: list[str] = Field(default_factory=list)
    reason: str | None = None
    intent: str | None = None
    suggestions: list[dict[str, str | int]] = Field(default_factory=list)
    outcome: DrugQAOutcome
    topic: str | None = None
    generator: Literal["local", "luna"] | None = None
    subject: str | None = None
    answer: str
    citations: list[DrugQACitationRead] = Field(default_factory=list)
    disclaimer: str


class KnowledgeChunkSourceRead(BaseModel):
    chunk_id: int
    document_id: int
    document_title: str
    active_ingredient: str
    source_name: str
    version: str
    section_title: str
    page_ref: str | None = None
    content: str
    metadata: dict[str, Any] = Field(default_factory=dict)
