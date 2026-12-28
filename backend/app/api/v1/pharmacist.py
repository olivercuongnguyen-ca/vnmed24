"""Pharmacist's review and fulfillment."""

from fastapi import APIRouter, Depends
from fastapi.responses import FileResponse
from sqlalchemy import text
from app.api.deps import require_role
from app.core.db import engine
from app.core.storage import LocalStorageAdapter
from app.schemas.pharmacist import (
    PharmacistDispatchRequest,
    PharmacistOrderItemsPatchRequest,
    PharmacistRejectRequest,
    ReturnDecisionRequest,
)
from app.schemas.return_request import ReturnRequestRead
from app.services import orders as svc

router = APIRouter(prefix="/pharmacist", tags=["pharmacist"])
staff = Depends(require_role("PHARMACIST"))


@router.get("/catalog")
def catalog(user=staff):
    with engine.connect() as db:
        return dict(
            medicines=svc.rows(
                db,
                "SELECT id,brand_name,listed_price,stock_quantity,unit FROM medicines WHERE is_active ORDER BY id",
            ),
            partners=svc.rows(
                db, "SELECT id,name FROM partners WHERE is_active ORDER BY id"
            ),
        )


@router.get("/orders")
def list_orders(user=staff):
    with engine.connect() as db:
        return svc.listing(db, user)


@router.get("/orders/{id}")
def get_order(id: int, user=staff):
    with engine.begin() as db:
        return svc.detail(db, id, user)


@router.get("/orders/{id}/document")
def document(id: int, user=staff):
    with engine.connect() as db:
        o = svc.order(db, id, user)
    return FileResponse(
        LocalStorageAdapter().resolve_path(o["file_object_key"]),
        media_type=o["file_mime_type"],
        headers={
            "Cache-Control": "private, no-store",
            "X-Content-Type-Options": "nosniff",
        },
    )


@router.patch("/orders/{id}/items")
def patch_items(id: int, body: PharmacistOrderItemsPatchRequest, user=staff):
    with engine.begin() as db:
        return svc.review(db, id, user, body)


@router.post("/orders/{id}/dispatch")
def dispatch(id: int, body: PharmacistDispatchRequest, user=staff):
    with engine.begin() as db:
        o = svc.order(db, id, user, True)
        svc.require(
            o["revision"] == body.expected_revision
            and o["status"] == "PENDING_PHARMACIST"
            and o["confirmed_revision"] == o["revision"] - 1
            and o["reviewed_by"]
        )
        svc.inventory(db, id, user, "DISPATCH")
        svc.transition(db, o, user, "APPROVED_DISPATCH", body.note)
        return svc.detail(db, id, user)


@router.post("/orders/{id}/reject")
def reject(id: int, body: PharmacistRejectRequest, user=staff):
    with engine.begin() as db:
        o = svc.order(db, id, user, True)
        svc.require(o["status"] in ("PENDING_PHARMACIST", "PENDING_RECONFIRM"))
        svc.require(body.reason.strip(), "Cần lý do từ chối.", 422)
        db.execute(
            text("UPDATE orders SET reject_reason=:r WHERE id=:i"),
            dict(r=body.reason, i=id),
        )
        svc.transition(db, o, user, "REJECTED", body.reason)
        return svc.detail(db, id, user)


@router.post("/returns/{returnId}/decision", response_model=ReturnRequestRead)
def decide_return(returnId: int, body: ReturnDecisionRequest, user=staff):
    with engine.begin() as db:
        return svc.decide(db, returnId, user, body)
