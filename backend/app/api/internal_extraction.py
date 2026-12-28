"""Internal prescription extraction endpoint (AI-01), protected by X-Service-Token."""
from __future__ import annotations

import os
from pathlib import Path
from typing import Optional

from fastapi import APIRouter, Depends, Header, HTTPException, Response

from app.api.internal_rag import verify_service_token
from app.extraction.schemas import ExtractionRequest, ExtractionResponse
from app.extraction.service import ExtractionService

router = APIRouter(prefix="/internal/v1/extraction", tags=["internal-extraction"])


def get_extraction_service() -> ExtractionService:
    image_dir = Path(os.getenv("IMAGE_DIR", "/storage/prescriptions"))
    return ExtractionService(image_dir=image_dir)


@router.post("/parse", response_model=ExtractionResponse, dependencies=[Depends(verify_service_token)])
def parse_prescription(
    payload: ExtractionRequest,
    response: Response,
    x_request_id: Optional[str] = Header(default=None),
    service: ExtractionService = Depends(get_extraction_service),
):
    response.headers["X-Request-ID"] = x_request_id or str(payload.request_id)
    try:
        return service.parse(payload)
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc)) from None
