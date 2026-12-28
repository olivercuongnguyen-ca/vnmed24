"""Local prescription review. No writes to orders, medicines or stock."""
import json
import os

from fastapi import APIRouter, Depends, HTTPException, Request
from fastapi.responses import FileResponse
from pydantic import BaseModel, ConfigDict, Field
from sqlalchemy import text
from starlette.concurrency import run_in_threadpool

from app.api.deps import require_role
from app.core.db import engine
from app.core.storage import LocalStorageAdapter
from app.services.ai.factory import get_prescription_reader
from app.services.matching.rx_match import match_line
from .medicines import query

router = APIRouter(prefix="/prescriptions", tags=["prescription drafts"])
viewer = require_role("BUYER", "PHARMACIST")
pharmacist = require_role("PHARMACIST")
LIMIT = 10_000_000


class Line(BaseModel):
    model_config = ConfigDict(extra="forbid", str_strip_whitespace=True)
    drug_name: str = Field(max_length=255)
    strength: str = Field(default="", max_length=255)
    form: str = Field(default="", max_length=255)
    route: str = Field(default="", max_length=255)
    package_count: str = Field(default="", max_length=32)
    sku: str | None = Field(default=None, pattern=r"^SKU-[a-f0-9]{20}$")
    uncertain: bool = False


class Edit(BaseModel):
    version: int = Field(gt=0)
    lines: list[Line] = Field(min_length=1, max_length=30)


def draft(pid, user):
    with engine.connect() as db:
        row = db.execute(text("""
            SELECT * FROM rx.drafts WHERE id=:id AND (buyer_id=:uid OR :staff)
        """), dict(id=pid, uid=user.id, staff=user.role == "PHARMACIST")).mappings().first()
    if not row:
        raise HTTPException(404, "Không tìm thấy bản nháp.")
    return row


def public(row):
    return {k: row[k] for k in ("id", "created_at", "version", "lines")}


@router.get("")
def recent(user=Depends(viewer)):
    with engine.connect() as db:
        return db.execute(text("""
            SELECT id, created_at, version FROM rx.drafts
            WHERE buyer_id=:uid OR :staff ORDER BY id DESC LIMIT 50
        """), dict(uid=user.id, staff=user.role == "PHARMACIST")).mappings().all()


def extract(content, mime, uid):
    if os.getenv("PRESCRIPTION_PROVIDER") != "local":
        raise HTTPException(503, "Chưa bật máy đọc đơn local.")
    storage = LocalStorageAdapter()
    key, mime = storage.save(content, mime)
    try:
        result = get_prescription_reader().parse(content, mime)
        lines = [
            Line(drug_name=r.drug_name, strength=r.strength or "", form=r.dosage_form or "",
                 route=r.route or "", uncertain=r.needs_review,
                 package_count=f"{r.quantity} {r.unit}" if r.quantity and r.unit else "").model_dump()
            for r in result.items
        ]
        with engine.begin() as db:
            row = db.execute(text("""
                INSERT INTO rx.drafts(buyer_id, object_key, mime, original, lines)
                VALUES (:uid, :key, :mime, CAST(:original AS jsonb), CAST(:lines AS jsonb))
                RETURNING *
            """), dict(uid=uid, key=key, mime=mime,
                       original=json.dumps([i.model_dump() for i in result.items]),
                       lines=json.dumps(lines))).mappings().one()
        return public(row)
    except Exception:
        storage.resolve_path(key).unlink(missing_ok=True)
        raise


@router.post("", status_code=201)
async def upload(request: Request, user=Depends(require_role("BUYER"))):
    mime = request.headers.get("content-type", "").split(";")[0].lower()
    if mime not in ("image/png", "image/jpeg"):
        raise HTTPException(415, "Chỉ nhận ảnh JPEG hoặc PNG.")
    data = bytearray()
    async for chunk in request.stream():
        if len(data) + len(chunk) > LIMIT:
            raise HTTPException(413, "Ảnh vượt quá 10 MB.")
        data.extend(chunk)
    return await run_in_threadpool(extract, bytes(data), mime, user.id)


@router.get("/{pid}")
def detail(pid: int, user=Depends(viewer)):
    return public(draft(pid, user))


@router.get("/{pid}/image")
def image(pid: int, user=Depends(viewer)):
    row = draft(pid, user)
    return FileResponse(LocalStorageAdapter().resolve_path(row.object_key), media_type=row.mime,
                        headers={"Cache-Control": "private, no-store", "X-Content-Type-Options": "nosniff"})


def compare(lines):
    rows = query("""
        SELECT p.sku_code AS sku, m.name, m.strength, m.form, m.ingredient,
               m.registration, m.manufacturer, p.pack AS packaging, p.unit,
               p.wholesale, p.declared_at, p.external_id AS source_id
        FROM dav.catalog m JOIN dav.packages p ON p.medicine_id=m.id
        ORDER BY p.sku_code
    """)
    if not rows:
        raise HTTPException(503, "Danh mục DAV chưa được công bố.")
    return [match_line(rows, line) for line in lines]


CONFLICT = "Đã có bản mới. Hãy tải lại trước khi sửa tiếp."


@router.post("/{pid}/check")
def check(pid: int, body: Edit, user=Depends(pharmacist)):
    if draft(pid, user).version != body.version:
        raise HTTPException(409, CONFLICT)
    return compare(body.lines)


@router.put("/{pid}")
def save(pid: int, body: Edit, user=Depends(pharmacist)):
    if draft(pid, user).version != body.version:
        raise HTTPException(409, CONFLICT)
    selected = [line for line in body.lines if line.sku]
    if selected and any(r["status"] != "MATCHED" for r in compare(selected)):
        raise HTTPException(422, "Quy cách chưa khớp. Hãy đối chiếu lại.")
    with engine.begin() as db:
        row = db.execute(text("""
            UPDATE rx.drafts SET lines=CAST(:lines AS jsonb), version=version+1, editor_id=:uid
            WHERE id=:id AND version=:version AND NOT submitted RETURNING *
        """), dict(id=pid, uid=user.id, version=body.version,
                   lines=json.dumps([line.model_dump() for line in body.lines]))).mappings().first()
        if not row:
            raise HTTPException(409, CONFLICT)
        return public(row)
