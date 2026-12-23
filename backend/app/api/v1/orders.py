"""Buyer and delivery order route stubs (501 Not Implemented)."""
from fastapi import APIRouter, Depends, File, HTTPException, UploadFile

from app.api.deps import require_role
from app.schemas.order import (
    DeliveryStatusUpdateRequest,
    OrderCancelRequest,
    OrderConfirmRequest,
    OrderDetailRead,
    OrderSummaryRead,
)
from app.schemas.return_request import ReturnRequestCreate, ReturnRequestRead
from app.schemas.session import UserRead

router = APIRouter(prefix="/orders", tags=["orders"])


def _not_implemented() -> None:
    raise HTTPException(status_code=501, detail="Not Implemented")


@router.post("/from-prescription", response_model=OrderDetailRead, status_code=201)
def create_order_from_prescription(
    file: UploadFile = File(...),
    _: UserRead = Depends(require_role("BUYER")),
) -> OrderDetailRead:
    _not_implemented()


@router.get("", response_model=list[OrderSummaryRead])
def list_buyer_orders(
    _: UserRead = Depends(require_role("BUYER")),
) -> list[OrderSummaryRead]:
    _not_implemented()


@router.get("/{id}", response_model=OrderDetailRead)
def get_buyer_order(
    id: int,
    _: UserRead = Depends(require_role("BUYER")),
) -> OrderDetailRead:
    _not_implemented()


@router.post("/{id}/confirm", response_model=OrderDetailRead)
def confirm_order(
    id: int,
    payload: OrderConfirmRequest,
    _: UserRead = Depends(require_role("BUYER")),
) -> OrderDetailRead:
    _not_implemented()


@router.post("/{id}/cancel", response_model=OrderDetailRead)
def cancel_order(
    id: int,
    payload: OrderCancelRequest,
    _: UserRead = Depends(require_role("BUYER")),
) -> OrderDetailRead:
    _not_implemented()


@router.post("/{id}/returns", response_model=ReturnRequestRead, status_code=201)
def create_return_request(
    id: int,
    payload: ReturnRequestCreate,
    _: UserRead = Depends(require_role("BUYER")),
) -> ReturnRequestRead:
    _not_implemented()


@router.post("/{id}/delivery-status", response_model=OrderDetailRead)
def update_delivery_status(
    id: int,
    payload: DeliveryStatusUpdateRequest,
    _: UserRead = Depends(require_role("PHARMACIST", "SHIPPER")),
) -> OrderDetailRead:
    _not_implemented()
