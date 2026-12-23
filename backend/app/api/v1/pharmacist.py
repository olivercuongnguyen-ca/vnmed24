"""Pharmacist order review and return decision route stubs (501 Not Implemented)."""
from fastapi import APIRouter, Depends, HTTPException

from app.api.deps import require_role
from app.schemas.order import OrderDetailRead, OrderSummaryRead
from app.schemas.pharmacist import (
    PharmacistDispatchRequest,
    PharmacistOrderItemsPatchRequest,
    PharmacistRejectRequest,
    ReturnDecisionRequest,
)
from app.schemas.return_request import ReturnRequestRead
from app.schemas.session import UserRead

router = APIRouter(prefix="/pharmacist", tags=["pharmacist"])


def _not_implemented() -> None:
    raise HTTPException(status_code=501, detail="Not Implemented")


@router.get("/orders", response_model=list[OrderSummaryRead])
def list_pharmacist_orders(
    _: UserRead = Depends(require_role("PHARMACIST")),
) -> list[OrderSummaryRead]:
    _not_implemented()


@router.get("/orders/{id}", response_model=OrderDetailRead)
def get_pharmacist_order(
    id: int,
    _: UserRead = Depends(require_role("PHARMACIST")),
) -> OrderDetailRead:
    _not_implemented()


@router.get("/orders/{id}/document")
def get_pharmacist_order_document(
    id: int,
    _: UserRead = Depends(require_role("PHARMACIST")),
):
    _not_implemented()


@router.patch("/orders/{id}/items", response_model=OrderDetailRead)
def patch_pharmacist_order_items(
    id: int,
    payload: PharmacistOrderItemsPatchRequest,
    _: UserRead = Depends(require_role("PHARMACIST")),
) -> OrderDetailRead:
    _not_implemented()


@router.post("/orders/{id}/dispatch", response_model=OrderDetailRead)
def dispatch_order(
    id: int,
    payload: PharmacistDispatchRequest,
    _: UserRead = Depends(require_role("PHARMACIST")),
) -> OrderDetailRead:
    _not_implemented()


@router.post("/orders/{id}/reject", response_model=OrderDetailRead)
def reject_order(
    id: int,
    payload: PharmacistRejectRequest,
    _: UserRead = Depends(require_role("PHARMACIST")),
) -> OrderDetailRead:
    _not_implemented()


@router.post("/returns/{returnId}/decision", response_model=ReturnRequestRead)
def decide_return_request(
    returnId: int,
    payload: ReturnDecisionRequest,
    _: UserRead = Depends(require_role("PHARMACIST")),
) -> ReturnRequestRead:
    _not_implemented()
