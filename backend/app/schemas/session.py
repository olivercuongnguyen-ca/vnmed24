"""Session and user schemas."""
from datetime import datetime
from typing import Literal

from pydantic import BaseModel, Field

UserRole = Literal["BUYER", "PHARMACIST", "SHIPPER"]


class SessionCreateRequest(BaseModel):
    username: str = Field(..., min_length=1, max_length=100)


class UserRead(BaseModel):
    id: int
    username: str
    display_name: str
    role: UserRole
    created_at: datetime


class SessionResponse(BaseModel):
    user: UserRead
    expires_at: datetime


class LogoutResponse(BaseModel):
    revoked: bool
