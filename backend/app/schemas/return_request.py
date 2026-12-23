"""Return request schemas."""
from datetime import datetime
from typing import Literal

from pydantic import BaseModel, Field

ReturnStatus = Literal["PENDING", "APPROVED", "REJECTED"]


class ReturnRequestCreate(BaseModel):
    reason: str = Field(..., min_length=1, max_length=1000)


class ReturnRequestRead(BaseModel):
    id: int
    order_id: int
    buyer_id: int
    reason: str
    status: ReturnStatus
    reviewer_id: int | None = None
    reviewed_at: datetime | None = None
    created_at: datetime
