"""Access only the loopback worker forwarded by Docker Desktop."""
import json
import os
from pathlib import Path
from urllib.error import HTTPError
from urllib.request import build_opener, HTTPRedirectHandler, ProxyHandler, Request

from fastapi import HTTPException

from .contracts import ExtractedDrugItem, PrescriptionParseResult


class NoRedirect(HTTPRedirectHandler):
    def redirect_request(self, *args, **kwargs):
        return None


def call(endpoint, body, timeout):
    token = Path("/run/secrets/worker_token").read_text().strip()
    port = int(os.getenv("WORKER_PORT", "8045"))
    req = Request(f"http://host.docker.internal:{port}/" + endpoint, data=body,
                  headers={"X-Service-Token": token, "Content-Type": "application/octet-stream" if endpoint == "extract" else "application/json"})
    with build_opener(ProxyHandler({}), NoRedirect()).open(req, timeout=timeout) as response:
        return json.load(response)


def nearby(name):
    try:
        scores = call("nearby", json.dumps([name]).encode(), 8)
        return scores if isinstance(scores, dict) else {}
    except (OSError, ValueError):
        return {}


class LocalReader:
    def parse(self, content: bytes, mime_type: str) -> PrescriptionParseResult:
        if mime_type not in ("image/jpeg", "image/png"):
            raise HTTPException(415, "Chỉ nhận ảnh JPEG hoặc PNG.")
        try:
            rows = call("extract", content, 120)
            if not isinstance(rows, list) or not 1 <= len(rows) <= 30:
                raise HTTPException(422, "Không đọc được 1–30 dòng thuốc. Hãy chụp lại từng trang.")
            return PrescriptionParseResult(items=[
                ExtractedDrugItem(drug_name=r.get("drug_name") or "", strength=r.get("strength"),
                                  dosage_form=r.get("dosage_form"), route=r.get("route"),
                                  quantity=r.get("quantity"), unit=r.get("unit"),
                                  needs_review=bool(r.get("unreadable_fields") or not r.get("quantity")))
                for r in rows
            ])
        except HTTPError as exc:
            if exc.code in (413, 422):
                raise HTTPException(exc.code, "Ảnh quá lớn hoặc khó đọc. Hãy thử ảnh rõ hơn.") from None
            if exc.code == 429:
                raise HTTPException(429, "Máy đọc đang bận. Hãy thử lại sau.") from None
        except (ValueError, OSError, AttributeError):
            pass
        raise HTTPException(503, "Không kết nối được máy đọc đơn. Hãy kiểm tra worker và gửi lại.")
