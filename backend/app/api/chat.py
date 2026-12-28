"""Public chat endpoint (AI-02) with auth, ownership check, rate limit, and fault isolation (BR-06)."""
from __future__ import annotations

import time
from collections import defaultdict, deque
from typing import Optional

from fastapi import APIRouter, Depends, Header, HTTPException, Response
from sqlalchemy import text
from sqlalchemy.exc import SQLAlchemyError

from app.api.internal_rag import get_rag_service
from app.core.db import engine
from app.rag.schemas import (
    ChatQueryRequest,
    RagContext,
    RagMedicationContext,
    RagMode,
    RagQueryRequest,
    RagResponse,
)
from app.rag.service import HybridRagService

router = APIRouter(prefix="/api/v1/chat", tags=["chat"])

# In-memory sliding window rate limiter: 10 requests / 60s per user (CT-17).
RATE_LIMIT_MAX = 10
RATE_LIMIT_WINDOW_S = 60.0
_RATE_BUCKETS: dict[str, deque[float]] = defaultdict(deque)


def reset_rate_limits():
    _RATE_BUCKETS.clear()


def _enforce_rate_limit(user_key: str):
    now = time.monotonic()
    q = _RATE_BUCKETS[user_key]
    while q and now - q[0] > RATE_LIMIT_WINDOW_S:
        q.popleft()
    if len(q) >= RATE_LIMIT_MAX:
        raise HTTPException(status_code=429, detail="Quá hạn mức 10 câu hỏi/phút. Vui lòng thử lại sau.")
    q.append(now)


from app.api.auth import get_current_user


def build_rag_context(user: dict, prescription_id: Optional[int]) -> RagContext:
    """Verify ownership and APPROVED revision strictly on server side (never trust client flags)."""
    if prescription_id is None:
        return RagContext(mode=RagMode.GENERAL_QUERY, medications=[], prescription_verified=True)

    with engine.connect() as db:
        rx = db.execute(
            text("SELECT id, owner_id, revision, state FROM prescriptions WHERE id = :id"),
            {"id": prescription_id},
        ).mappings().first()
        if rx is None:
            raise HTTPException(status_code=404, detail="Không tìm thấy đơn thuốc")
        if user.get("role") == "BUYER" and rx["owner_id"] != user.get("id"):
            raise HTTPException(status_code=403, detail="Không có quyền truy cập đơn thuốc này")
        if rx["state"] != "APPROVED":
            return RagContext(mode=RagMode.VERIFIED_PRESCRIPTION, medications=[], prescription_verified=False)

        rows = db.execute(
            text("""
                SELECT
                    m.code AS drug_id,
                    coalesce(i.approved->>'drug_name', m.name) AS drug_name,
                    coalesce(i.approved->>'strength', m.strength) AS strength,
                    coalesce(i.approved->>'form', m.form) AS dosage_form
                FROM prescription_images img
                JOIN prescription_items i ON i.image_id = img.id
                LEFT JOIN medicines m ON m.id = i.medicine_id
                WHERE img.prescription_id = :pid AND img.revision = :rev
                ORDER BY i.position ASC
            """),
            {"pid": rx["id"], "rev": rx["revision"]},
        ).mappings().all()

    meds = [
        RagMedicationContext(
            drug_id=r["drug_id"],
            drug_name=r["drug_name"],
            strength=r["strength"],
            dosage_form=r["dosage_form"],
        )
        for r in rows
        if r["drug_name"]
    ]
    return RagContext(mode=RagMode.VERIFIED_PRESCRIPTION, medications=meds, prescription_verified=True)


@router.post("/query", response_model=RagResponse)
def chat_query(
    payload: ChatQueryRequest,
    response: Response,
    x_request_id: Optional[str] = Header(default=None),
    user: dict = Depends(get_current_user),
    service: HybridRagService = Depends(get_rag_service),
):
    req_id = x_request_id or str(payload.request_id)
    response.headers["X-Request-ID"] = req_id
    _enforce_rate_limit(str(user.get("id", "anon")))

    try:
        context = build_rag_context(user, payload.prescription_id)
    except HTTPException:
        raise
    except SQLAlchemyError:
        raise HTTPException(status_code=503, detail="Dịch vụ dữ liệu tạm thời gián đoạn") from None

    rag_req = RagQueryRequest(
        request_id=payload.request_id,
        question=payload.question,
        language=payload.language,
        context=context,
    )
    try:
        return service.answer(rag_req)
    except TimeoutError:
        raise HTTPException(status_code=504, detail="Dịch vụ hỏi đáp quá thời gian chờ") from None
    except Exception:
        raise HTTPException(status_code=503, detail="Dịch vụ hỏi đáp tạm thời gián đoạn") from None
