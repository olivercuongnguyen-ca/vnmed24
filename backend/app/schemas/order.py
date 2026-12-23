"""Order schemas for buyer and delivery flows."""
from datetime import datetime
from typing import Any, Literal

from pydantic import BaseModel, Field

OrderStatus = Literal[
    "AI_PROCESSING",
    "DRAFT_FOR_CUSTOMER",
    "PENDING_PHARMACIST",
    "PENDING_RECONFIRM",
    "APPROVED_DISPATCH",
    "SHIPPING",
    "DELIVERED",
    "CANCELLED",
    "REJECTED",
    "RETURN_REQUESTED",
    "RETURNED",
    "RETURN_REJECTED",
]

SupplySource = Literal["INTERNAL", "PARTNER"]
PricingStatus = Literal["PRICED", "PENDING_PRICE"]


class OrderItemRead(BaseModel):
    id: int
    order_id: int
    medicine_id: int | None = None
    extracted_json: dict[str, Any] = Field(default_factory=dict)
    drug_name: str
    dosage: str | None = None
    quantity: int = Field(..., gt=0)
    supply_source: SupplySource
    partner_id: int | None = None
    pricing_status: PricingStatus
    partner_cost_price: int | None = None
    unit_price: int | None = None
    line_total: int | None = None


class OrderSummaryRead(BaseModel):
    id: int
    buyer_id: int
    status: OrderStatus
    total_amount: int | None = None
    revision: int
    created_at: datetime
    updated_at: datetime


class OrderDetailRead(OrderSummaryRead):
    file_object_key: str
    file_mime_type: str
    idempotency_key: str | None = None
    reject_reason: str | None = None
    items: list[OrderItemRead] = Field(default_factory=list)


class OrderConfirmRequest(BaseModel):
    expected_revision: int = Field(..., gt=0)
    idempotency_key: str | None = Field(default=None, min_length=1, max_length=128)


class OrderCancelRequest(BaseModel):
    reason: str | None = Field(default=None, max_length=500)


class DeliveryStatusUpdateRequest(BaseModel):
    status: Literal["SHIPPING", "DELIVERED"]
    note: str | None = Field(default=None, max_length=500)
