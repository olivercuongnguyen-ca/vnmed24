"""Contract tests for AI-01 prescription extraction & OpenAI generator wrapper."""
from __future__ import annotations

import os
import sys
from pathlib import Path
from uuid import uuid4

import pytest
from fastapi.testclient import TestClient

os.environ.setdefault("POSTGRES_PASSWORD", "test-only")
ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / "backend"))

from app.api import internal_extraction as iext_api  # noqa: E402
from app.extraction.schemas import ExtractedMedication, ExtractionRequest, ExtractionStatus  # noqa: E402
from app.extraction.service import (  # noqa: E402
    ExtractionService,
    OllamaVisionExtractor,
    StubPrescriptionExtractor,
    TwoStageOcrExtractor,
    build_extractor,
    group_ocr_boxes_into_lines,
    resolve_safe_image_path,
)
from app.main import app  # noqa: E402


def test_resolve_safe_image_path_blocks_traversal_and_urls(tmp_path):
    with pytest.raises(ValueError):
        resolve_safe_image_path("https://evil.example/a.png", tmp_path)
    with pytest.raises(ValueError):
        resolve_safe_image_path("../secret.png", tmp_path)
    with pytest.raises(ValueError):
        resolve_safe_image_path("/etc/passwd", tmp_path)
    ok = resolve_safe_image_path("rx_01.png", tmp_path)
    assert ok == (tmp_path / "rx_01.png").resolve()


def test_partial_extraction_flags_unreadable_and_requires_review(tmp_path):
    img = tmp_path / "rx1.png"
    img.write_bytes(b"fake-png")
    extractor = StubPrescriptionExtractor([
        ExtractedMedication(position=1, drug_name="Paracetamol", strength="500mg", quantity=10)
    ])
    svc = ExtractionService(image_dir=tmp_path, extractor=extractor)
    resp = svc.parse(ExtractionRequest(request_id=uuid4(), prescription_id=1, image_reference="rx1.png"))
    assert resp.status == ExtractionStatus.PARTIAL
    assert resp.requires_pharmacist_review is True
    assert "UNREADABLE" in resp.warnings
    assert "dosage_form" in resp.data.medications[0].unreadable_fields
    assert "unit" in resp.data.medications[0].unreadable_fields
    assert "instructions" in resp.data.medications[0].unreadable_fields


def test_ai01_endpoint_auth_and_schema(monkeypatch, tmp_path):
    img = tmp_path / "rx2.png"
    img.write_bytes(b"fake-png")
    monkeypatch.setenv("INTERNAL_SERVICE_TOKEN", "ext-secret")
    extractor = StubPrescriptionExtractor([
        ExtractedMedication(
            position=1,
            drug_name="Paracetamol",
            strength="500mg",
            dosage_form="Viên nén",
            quantity=10,
            unit="viên",
            instructions="Ngày 2 lần",
        )
    ])
    app.dependency_overrides[iext_api.get_extraction_service] = lambda: ExtractionService(tmp_path, extractor)
    client = TestClient(app)
    try:
        rid = str(uuid4())
        # Missing token -> 401
        assert client.post(
            "/internal/v1/extraction/parse",
            json={"request_id": rid, "prescription_id": 1, "image_reference": "rx2.png"},
        ).status_code == 401

        # Valid call -> SUCCESS, requires_pharmacist_review=True
        r = client.post(
            "/internal/v1/extraction/parse",
            headers={"X-Service-Token": "ext-secret", "X-Request-ID": rid},
            json={"request_id": rid, "prescription_id": 1, "image_reference": "rx2.png"},
        )
        assert r.status_code == 200
        assert r.headers["X-Request-ID"] == rid
        body = r.json()
        assert body["status"] == "SUCCESS"
        assert body["requires_pharmacist_review"] is True

        # Path traversal -> 400
        bad = client.post(
            "/internal/v1/extraction/parse",
            headers={"X-Service-Token": "ext-secret"},
            json={"request_id": rid, "prescription_id": 1, "image_reference": "../secret.png"},
        )
        assert bad.status_code == 400
    finally:
        app.dependency_overrides.clear()


def test_group_ocr_boxes_into_lines_preserves_reading_order():
    boxes = [
        (200.0, 52.0, "10 viên"),
        (50.0, 50.0, "Paracetamol 500mg"),
        (55.0, 90.0, "Ngày uống 2 lần"),
    ]
    lines = group_ocr_boxes_into_lines(boxes, y_tolerance=12.0)
    assert lines == ["Paracetamol 500mg 10 viên", "Ngày uống 2 lần"]


def test_build_extractor_and_mocked_ollama_adapters(monkeypatch, tmp_path):
    assert isinstance(build_extractor("stub"), StubPrescriptionExtractor)
    assert isinstance(build_extractor("ollama_vl"), OllamaVisionExtractor)
    assert isinstance(build_extractor("ocr_llm"), TwoStageOcrExtractor)
    with pytest.raises(ValueError):
        build_extractor("invalid_provider")

    from PIL import Image

    img = tmp_path / "rx_local.png"
    Image.new("RGB", (64, 64), color="white").save(img, format="PNG")

    class FakeResp:
        def raise_for_status(self):
            return None

        def json(self):
            return {
                "message": {
                    "content": '{"medications":[{"position":1,"drug_name":"Paracetamol","strength":"500mg","dosage_form":"Viên nén","quantity":10,"unit":"viên","instructions":"Sáng 1 tối 1"}],"warnings":[]}'
                }
            }

    class FakeClient:
        def __init__(self, *args, **kwargs):
            pass

        def __enter__(self):
            return self

        def __exit__(self, *args):
            return False

        def post(self, url, json=None):
            assert url.endswith("/api/chat")
            return FakeResp()

    import app.extraction.service as ext_svc

    monkeypatch.setattr(ext_svc.httpx, "Client", FakeClient)

    m1 = OllamaVisionExtractor().extract(img, "vi")
    assert m1[0][0].drug_name == "Paracetamol"
    assert m1[0][0].quantity == 10

    m2 = TwoStageOcrExtractor(ocr_runner=lambda _: ["Paracetamol 500mg 10 viên"]).extract(img, "vi")
    assert m2[0][0].drug_name == "Paracetamol"
    assert m2[0][0].unreadable_fields == []
