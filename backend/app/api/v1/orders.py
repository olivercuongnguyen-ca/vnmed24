"""Buyer and delivery actions."""

from fastapi import APIRouter, Depends, Form, UploadFile
from app.api.deps import require_role
from app.core.db import engine
from app.core.storage import LocalStorageAdapter
from app.schemas.order import (
    OrderCancelRequest,
    OrderConfirmRequest,
    DeliveryStatusUpdateRequest,
)
from app.schemas.return_request import ReturnRequestCreate, ReturnRequestRead
from app.services import orders as svc
from app.services.order_documents import extract

router = APIRouter(prefix="/orders", tags=["orders"])
buyer = Depends(require_role("BUYER"))
shipper = Depends(require_role("SHIPPER"))


@router.post("/from-prescription", status_code=201)
def create_order_from_prescription(
    file: UploadFile | None = None,
    draft_id: int | None = Form(None),
    version: int | None = Form(None),
    user=buyer,
):
    if file is None:
        svc.require(draft_id and version, "Cần tệp hoặc mã nháp và phiên bản.", 422)
        with engine.begin() as db:
            return svc.create(db, user, draft_id=draft_id, version=version)
    svc.require(draft_id is None and version is None, "Chỉ gửi một nguồn.", 422)
    storage = LocalStorageAdapter()
    raw = file.file.read(storage.max_upload_bytes + 1)
    svc.require(len(raw) <= storage.max_upload_bytes, "Tệp quá lớn.", 413)
    key, mime = storage.save(raw, file.content_type)
    try:
        lines = extract(raw, mime)
        with engine.begin() as db:
            return svc.create(db, user, document=(key, mime, lines))
    except Exception:
        storage.delete(key)
        raise


@router.get("")
def list_buyer_orders(user=buyer):
    with engine.connect() as db:
        return svc.listing(db, user)


@router.get("/delivery/queue")
def delivery_queue(user=shipper):
    with engine.connect() as db:
        return svc.rows(
            db,
            "SELECT id,status FROM orders WHERE status IN ('APPROVED_DISPATCH','SHIPPING') ORDER BY id",
        )


@router.get("/{id}")
def get_buyer_order(id: int, user=buyer):
    with engine.begin() as db:
        return svc.detail(db, id, user)


@router.post("/{id}/confirm")
def confirm_order(id: int, body: OrderConfirmRequest, user=buyer):
    with engine.begin() as db:
        return svc.confirm(db, id, user, body)


@router.post("/{id}/cancel")
def cancel_order(id: int, body: OrderCancelRequest, user=buyer):
    with engine.begin() as db:
        o = svc.order(db, id, user, True)
        svc.require(
            o["status"]
            in (
                "DRAFT_FOR_CUSTOMER",
                "PENDING_PHARMACIST",
                "PENDING_RECONFIRM",
                "APPROVED_DISPATCH",
            )
        )
        if o["status"] == "APPROVED_DISPATCH":
            svc.inventory(db, id, user, "CANCEL")
        svc.transition(db, o, user, "CANCELLED", body.reason)
        return svc.detail(db, id, user)


@router.post("/{id}/returns", response_model=ReturnRequestRead, status_code=201)
def request_return(id: int, body: ReturnRequestCreate, user=buyer):
    with engine.begin() as db:
        o = svc.order(db, id, user, True)
        svc.require(o["status"] == "DELIVERED")
        svc.require(body.reason.strip(), "Cần lý do hoàn.", 422)
        svc.transition(db, o, user, "RETURN_REQUESTED", body.reason)
        return svc.one(
            db,
            """INSERT INTO return_requests(order_id,buyer_id,reason)
                            VALUES(:i,:u,:r) RETURNING *""",
            i=id,
            u=user.id,
            r=body.reason,
        )


@router.post("/{id}/delivery-status")
def update_delivery(id: int, body: DeliveryStatusUpdateRequest, user=shipper):
    with engine.begin() as db:
        o = svc.order(db, id, user, True)
        svc.require(
            o["status"]
            == {"SHIPPING": "APPROVED_DISPATCH", "DELIVERED": "SHIPPING"}[body.status]
        )
        svc.transition(db, o, user, body.status, body.note)
        return {"id": id, "status": body.status}
