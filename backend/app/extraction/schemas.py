"""Pydantic contracts aligned with specs/001-prescription-oms/contracts/oms.md (AI-01)."""
from __future__ import annotations

from enum import Enum
from typing import Literal, Optional
from uuid import UUID

from pydantic import BaseModel, Field


class ExtractionStatus(str, Enum):
    SUCCESS = "SUCCESS"
    PARTIAL = "PARTIAL"
    FAILED = "FAILED"


class ExtractionRequest(BaseModel):
    request_id: UUID
    prescription_id: int = Field(gt=0)
    image_reference: str = Field(min_length=1, max_length=512)
    language: str = Field(default="vi", max_length=16)


class ExtractedMedication(BaseModel):
    position: int = Field(ge=1)
    drug_name: Optional[str] = None
    strength: Optional[str] = None
    dosage_form: Optional[str] = None
    quantity: Optional[int] = Field(default=None, gt=0)
    unit: Optional[str] = None
    route: Optional[str] = None
    instructions: Optional[str] = None
    unreadable_fields: list[str] = Field(default_factory=list)


class ExtractionData(BaseModel):
    medications: list[ExtractedMedication] = Field(default_factory=list)


class ExtractionResponse(BaseModel):
    request_id: UUID
    prescription_id: int
    status: ExtractionStatus
    data: ExtractionData = Field(default_factory=ExtractionData)
    warnings: list[str] = Field(default_factory=list)
    requires_pharmacist_review: Literal[True] = True
    processing_time_ms: int = Field(ge=0)
