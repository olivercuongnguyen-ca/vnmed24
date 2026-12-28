"""Pharmacist review, pricing, dispatch, and return decision schemas."""
from typing import Literal

from pydantic import BaseModel, Field

from app.schemas.order import PricingStatus, SupplySource


class PharmacistOrderItemPatch(BaseModel):
    item_id: int
    medicine_id: int | None = None
    drug_name: str | None = Field(default=None, min_length=1, max_length=255)
    dosage: str | None = Field(default=None, max_length=255)
    quantity: int | None = Field(default=None, gt=0)
    supply_source: SupplySource | None = None
    partner_id: int | None = None
    pricing_status: PricingStatus | None = None
    partner_cost_price: int | None = Field(default=None, gt=0)
    unit_price: int | None = Field(default=None, gt=0)


class PharmacistOrderItemsPatchRequest(BaseModel):
    publish: bool = False
    expected_revision: int = Field(..., gt=0)
    items: list[PharmacistOrderItemPatch] = Field(..., min_length=1)
    note: str | None = Field(default=None, max_length=500)


class PharmacistDispatchRequest(BaseModel):
    expected_revision: int = Field(..., gt=0)
    note: str | None = Field(default=None, max_length=500)


class PharmacistRejectRequest(BaseModel):
    reason: str = Field(..., min_length=1, max_length=500)


class ReturnDecisionRequest(BaseModel):
    decision: Literal["APPROVED", "REJECTED"]
    note: str | None = Field(default=None, max_length=500)
