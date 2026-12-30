"""Shared AI DTO contracts for parallel Software & Data Science development."""
from typing import Any, Literal

from pydantic import BaseModel, Field

DrugQAOutcome = Literal["ANSWERED", "NO_EVIDENCE", "REFER_PHARMACIST"]


class ExtractedDrugItem(BaseModel):
    drug_name: str
    dosage: str | None = None
    strength: str | None = None
    dosage_form: str | None = None
    route: str | None = None
    needs_review: bool = False
    quantity: int | None = Field(None, gt=0)
    unit: str | None = None
    confidence: float | None = Field(None, ge=0.0, le=1.0)
    raw_text: str | None = None


class PrescriptionParseResult(BaseModel):
    items: list[ExtractedDrugItem] = Field(default_factory=list)
    warnings: list[str] = Field(default_factory=list)
    raw_metadata: dict[str, Any] = Field(default_factory=dict)


class PartnerSuggestion(BaseModel):
    partner_id: int
    name: str
    phone: str
    address: str
    district: str
    distance_km: float | None = None


class DrugQAInput(BaseModel):
    previous_focus: list[str] = Field(default_factory=list,max_length=8)
    confirmed_ingredient: str | None = Field(None,max_length=250)
    pending_topic: Literal["definition","usage","administration","effects","contra","storage","warnings"] | None = None
    query: str = Field(..., min_length=1)
    previous_subject: str | None = Field(None, max_length=250)
    previous_topic: Literal["definition","usage","administration","effects","contra","storage","warnings"] | None = None
    order_id: str | None = None
    order_drug_names: list[str] = Field(default_factory=list)


class DrugQACitation(BaseModel):
    chunk_id: int
    document_title: str
    section_title: str
    page_ref: str | None = None
    similarity_score: float


class DrugQAResult(BaseModel):
    focus: list[str] = Field(default_factory=list)
    reason: str | None = None
    intent: str | None = None
    suggestions: list[dict[str, str | int]] = Field(default_factory=list)
    outcome: DrugQAOutcome
    topic: str | None = None
    generator: Literal["local", "luna"] | None = None
    subject: str | None = None
    answer: str
    citations: list[DrugQACitation] = Field(default_factory=list)
    disclaimer: str
