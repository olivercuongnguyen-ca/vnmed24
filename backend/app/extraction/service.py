"""Prescription extraction service (AI-01) with path-safety and pluggable local/cloud extractors."""
from __future__ import annotations

import base64
import io
import json
import os
import time
from pathlib import Path
from typing import Optional, Protocol

import httpx

from app.extraction.schemas import (
    ExtractedMedication,
    ExtractionData,
    ExtractionRequest,
    ExtractionResponse,
    ExtractionStatus,
)

CORE_FIELDS = ("drug_name", "strength", "dosage_form", "quantity", "unit", "instructions")

EXTRACTION_PROMPT = (
    "Trích xuất danh sách thuốc từ ảnh đơn thuốc thành JSON đúng schema: "
    '{"medications":[{"position":1,"drug_name":null,"strength":null,"dosage_form":null,'
    '"quantity":null,"unit":null,"instructions":null}],"warnings":[]}. '
    "Quy tắc bắt buộc: chép nguyên văn tên thuốc nhìn thấy trên ảnh (kể cả tên biệt dược lạ hoặc tên mô phỏng); "
    "giữ nguyên khoảng trắng giữa số và đơn vị trong strength nếu có; "
    "chỉ để null khi chữ thực sự bị mờ/bị che/không có trên ảnh; "
    "KHÔNG suy quantity từ instructions."
)


class PrescriptionExtractor(Protocol):
    model_name: str

    def extract(self, image_path: Path, language: str) -> tuple[list[ExtractedMedication], list[str]]:
        ...


def resolve_safe_image_path(image_reference: str, base_dir: Path) -> Path:
    """Block arbitrary URLs and path traversal outside IMAGE_DIR (AI-01 security rule)."""
    ref = (image_reference or "").strip()
    if "://" in ref or ref.startswith(("\\\\", "/")):
        raise ValueError("Chỉ chấp nhận đường dẫn ảnh tương đối nội bộ trong IMAGE_DIR")
    base = base_dir.resolve()
    target = (base / ref).resolve()
    try:
        target.relative_to(base)
    except ValueError:
        raise ValueError("Đường dẫn ảnh vượt ra ngoài thư mục được phép") from None
    return target


def flag_unreadable(med: ExtractedMedication) -> ExtractedMedication:
    """Mark any missing/null required field as UNREADABLE without guessing values (BR-02)."""
    missing = [f for f in CORE_FIELDS if getattr(med, f) in (None, "")]
    merged = list(dict.fromkeys([*med.unreadable_fields, *missing]))
    return med.model_copy(update={"unreadable_fields": merged})


def parse_medication_json(content: str) -> tuple[list[ExtractedMedication], list[str]]:
    parsed = json.loads(content)
    meds: list[ExtractedMedication] = []
    for i, m in enumerate(parsed.get("medications", []), start=1):
        raw_qty = m.get("quantity")
        qty: Optional[int] = None
        if isinstance(raw_qty, int) and raw_qty > 0:
            qty = raw_qty
        elif isinstance(raw_qty, str) and raw_qty.strip().isdigit() and int(raw_qty.strip()) > 0:
            qty = int(raw_qty.strip())
        meds.append(
            flag_unreadable(
                ExtractedMedication(
                    position=int(m.get("position") or i),
                    drug_name=m.get("drug_name") or None,
                    strength=m.get("strength") or None,
                    dosage_form=m.get("dosage_form") or None,
                    quantity=qty,
                    unit=m.get("unit") or None,
                    instructions=m.get("instructions") or None,
                )
            )
        )
    return meds, [str(w) for w in parsed.get("warnings", [])]


def encode_image_resized_b64(image_path: Path, max_side: int = 1600) -> tuple[str, str]:
    """Read image and resize longest edge <= max_side (if Pillow is installed) to protect 8 GB VRAM."""
    raw = image_path.read_bytes()
    mime = "image/png" if image_path.suffix.lower() == ".png" else "image/jpeg"
    try:
        from PIL import Image, ImageOps  # type: ignore

        with Image.open(io.BytesIO(raw)) as im:
            im = ImageOps.exif_transpose(im).convert("RGB")
            w, h = im.size
            if max(w, h) > max_side:
                scale = max_side / float(max(w, h))
                im = im.resize((int(w * scale), int(h * scale)))
            buf = io.BytesIO()
            im.save(buf, format="PNG")
            return base64.b64encode(buf.getvalue()).decode("ascii"), "image/png"
    except ImportError:
        return base64.b64encode(raw).decode("ascii"), mime


class StubPrescriptionExtractor:
    """Deterministic zero-cost extractor for contract testing without external VLM weights."""

    model_name = "stub-extractor"

    def __init__(self, medications: Optional[list[ExtractedMedication]] = None):
        self._meds = medications if medications is not None else []

    def extract(self, image_path: Path, language: str) -> tuple[list[ExtractedMedication], list[str]]:
        return [flag_unreadable(m) for m in self._meds], []


class OllamaVisionExtractor:
    """Method 1: End-to-End local VLM via Ollama (default qwen2.5vl:7b, Apache-2.0, 100% local)."""

    def __init__(
        self,
        model: Optional[str] = None,
        base_url: Optional[str] = None,
        max_side: int = 1600,
        timeout_s: float = 90.0,
    ):
        self.model_name = model or os.getenv("OLLAMA_VLM_MODEL", "qwen2.5vl:7b")
        self.base_url = (base_url or os.getenv("OLLAMA_BASE_URL", "http://localhost:11434")).rstrip("/")
        self.max_side = max_side
        self.timeout_s = timeout_s

    def extract(self, image_path: Path, language: str) -> tuple[list[ExtractedMedication], list[str]]:
        b64, _ = encode_image_resized_b64(image_path, max_side=self.max_side)
        body = {
            "model": self.model_name,
            "stream": False,
            "format": "json",
            "options": {"temperature": 0, "num_ctx": 4096},
            "messages": [
                {
                    "role": "user",
                    "content": EXTRACTION_PROMPT,
                    "images": [b64],
                }
            ],
        }
        with httpx.Client(timeout=self.timeout_s) as client:
            resp = client.post(f"{self.base_url}/api/chat", json=body)
            resp.raise_for_status()
        content = resp.json()["message"]["content"]
        return parse_medication_json(content)


def group_ocr_boxes_into_lines(boxes: list[tuple[float, float, str]], y_tolerance: float = 16.0) -> list[str]:
    """Group OCR boxes (x_center, y_center, text) into reading-order lines."""
    if not boxes:
        return []
    ordered = sorted(boxes, key=lambda b: (b[1], b[0]))
    lines: list[list[tuple[float, float, str]]] = []
    for item in ordered:
        if not lines or abs(item[1] - lines[-1][0][1]) > y_tolerance:
            lines.append([item])
        else:
            lines[-1].append(item)
    return [" ".join(t for _, _, t in sorted(line, key=lambda b: b[0]) if t.strip()) for line in lines]


class TwoStageOcrExtractor:
    """Method 2: Two-stage PaddleOCR (detect) + VietOCR (recognize) -> Ollama qwen2.5:7b text parser."""

    def __init__(
        self,
        llm_model: Optional[str] = None,
        base_url: Optional[str] = None,
        timeout_s: float = 60.0,
        ocr_runner=None,
    ):
        self.llm_model = llm_model or os.getenv("OLLAMA_PARSER_MODEL", "qwen2.5:7b")
        self.model_name = f"paddleocr+vietocr->{self.llm_model}"
        self.base_url = (base_url or os.getenv("OLLAMA_BASE_URL", "http://localhost:11434")).rstrip("/")
        self.timeout_s = timeout_s
        self._ocr_runner = ocr_runner  # Injectable for unit testing
        self._det = None
        self._rec = None

    def _run_ocr_lines(self, image_path: Path) -> list[str]:
        if self._ocr_runner is not None:
            return self._ocr_runner(image_path)
        os.environ.setdefault("FLAGS_use_mkldnn", "0")
        os.environ.setdefault("PADDLE_PDX_DISABLE_MODEL_SOURCE_CHECK", "True")
        from PIL import Image  # type: ignore

        if not hasattr(Image, "ANTIALIAS"):
            Image.ANTIALIAS = Image.Resampling.LANCZOS  # vietocr 0.3.x compat with Pillow 10+

        if self._det is None:
            from paddleocr import TextDetection  # type: ignore

            self._det = TextDetection(enable_mkldnn=False)
        if self._rec is None:
            from vietocr.tool.config import Cfg  # type: ignore
            from vietocr.tool.predictor import Predictor  # type: ignore

            cfg = Cfg.load_config_from_name("vgg_transformer")
            cfg["device"] = "cpu"  # Keep full VRAM for stage 2 LLM parser
            self._rec = Predictor(cfg)

        img = Image.open(image_path).convert("RGB")
        result = list(self._det.predict(str(image_path)))
        polys = result[0]["dt_polys"] if result and "dt_polys" in result[0] else []
        boxes_with_text: list[tuple[float, float, str]] = []
        for poly in polys:
            xs = [float(p[0]) for p in poly]
            ys = [float(p[1]) for p in poly]
            x1, y1, x2, y2 = int(max(0, min(xs))), int(max(0, min(ys))), int(max(xs)), int(max(ys))
            if x2 <= x1 or y2 <= y1:
                continue
            crop = img.crop((x1, y1, x2, y2))
            text = self._rec.predict(crop).strip()
            if text:
                boxes_with_text.append((sum(xs) / 4.0, sum(ys) / 4.0, text))
        return group_ocr_boxes_into_lines(boxes_with_text)

    def extract(self, image_path: Path, language: str) -> tuple[list[ExtractedMedication], list[str]]:
        lines = self._run_ocr_lines(image_path)
        if not lines:
            return [], ["OCR_EMPTY"]
        ocr_text = "\n".join(f"{i+1}. {ln}" for i, ln in enumerate(lines))
        prompt = f"{EXTRACTION_PROMPT}\n\nVăn bản OCR đọc được từ đơn thuốc (theo đúng thứ tự dòng):\n{ocr_text}"
        body = {
            "model": self.llm_model,
            "stream": False,
            "format": "json",
            "options": {"temperature": 0, "num_ctx": 4096},
            "messages": [{"role": "user", "content": prompt}],
        }
        with httpx.Client(timeout=self.timeout_s) as client:
            resp = client.post(f"{self.base_url}/api/chat", json=body)
            resp.raise_for_status()
        content = resp.json()["message"]["content"]
        return parse_medication_json(content)


class OpenAIVisionExtractor:
    """Optional OpenAI Vision extractor via httpx (reads OPENAI_API_KEY from env only)."""

    def __init__(
        self,
        api_key: Optional[str] = None,
        model: Optional[str] = None,
        base_url: str = "https://api.openai.com/v1",
        timeout_s: float = 28.0,
    ):
        self.api_key = api_key or os.getenv("OPENAI_API_KEY", "")
        self.model_name = model or os.getenv("OPENAI_VISION_MODEL") or os.getenv("OPENAI_MODEL", "gpt-4o-mini")
        self.base_url = base_url.rstrip("/")
        self.timeout_s = timeout_s

    def extract(self, image_path: Path, language: str) -> tuple[list[ExtractedMedication], list[str]]:
        if not self.api_key:
            raise RuntimeError("OPENAI_API_KEY is not configured")
        b64, mime = encode_image_resized_b64(image_path, max_side=1600)
        body = {
            "model": self.model_name,
            "temperature": 0,
            "response_format": {"type": "json_object"},
            "messages": [
                {
                    "role": "user",
                    "content": [
                        {"type": "text", "text": EXTRACTION_PROMPT},
                        {"type": "image_url", "image_url": {"url": f"data:{mime};base64,{b64}"}},
                    ],
                }
            ],
        }
        headers = {"Authorization": f"Bearer {self.api_key}", "Content-Type": "application/json"}
        with httpx.Client(timeout=self.timeout_s) as client:
            resp = client.post(f"{self.base_url}/chat/completions", headers=headers, json=body)
            resp.raise_for_status()
        content = resp.json()["choices"][0]["message"]["content"]
        return parse_medication_json(content)


class LocalExtractor:
    model_name = "Qwen3-VL+RapidOCR"

    def extract(self, image_path, language):
        from app.core.ai import call
        rows = call("extract",data=image_path.read_bytes(),timeout=115)
        return [ExtractedMedication(**row) for row in rows], []


def build_extractor(provider: Optional[str] = None) -> PrescriptionExtractor:
    """Factory selecting extraction provider via EXTRACTION_PROVIDER env var."""
    chosen = (provider or os.getenv("EXTRACTION_PROVIDER", "ollama_vl")).strip().lower()
    if chosen == "local":
        return LocalExtractor()
    if chosen == "stub":
        return StubPrescriptionExtractor()
    if chosen == "ollama_vl":
        return OllamaVisionExtractor()
    if chosen == "ocr_llm":
        return TwoStageOcrExtractor()
    if chosen == "openai":
        return OpenAIVisionExtractor()
    raise ValueError(f"Unsupported EXTRACTION_PROVIDER: {chosen}")


class ExtractionService:
    def __init__(self, image_dir: Path, extractor: Optional[PrescriptionExtractor] = None):
        self.image_dir = image_dir
        self.extractor: PrescriptionExtractor = extractor or build_extractor()

    def parse(self, req: ExtractionRequest) -> ExtractionResponse:
        t0 = time.perf_counter()
        path = resolve_safe_image_path(req.image_reference, self.image_dir)
        if not path.exists():
            return ExtractionResponse(
                request_id=req.request_id,
                prescription_id=req.prescription_id,
                status=ExtractionStatus.FAILED,
                data=ExtractionData(medications=[]),
                warnings=["IMAGE_NOT_FOUND"],
                requires_pharmacist_review=True,
                processing_time_ms=int((time.perf_counter() - t0) * 1000),
            )
        try:
            meds, warnings = self.extractor.extract(path, req.language)
        except Exception as exc:
            return ExtractionResponse(
                request_id=req.request_id,
                prescription_id=req.prescription_id,
                status=ExtractionStatus.FAILED,
                data=ExtractionData(medications=[]),
                warnings=[f"EXTRACTION_ERROR:{type(exc).__name__}"],
                requires_pharmacist_review=True,
                processing_time_ms=int((time.perf_counter() - t0) * 1000),
            )

        meds = [flag_unreadable(m) for m in meds]
        if not meds:
            status = ExtractionStatus.FAILED
            warnings.append("NO_MEDICATION_DETECTED")
        elif any(m.unreadable_fields for m in meds):
            status = ExtractionStatus.PARTIAL
            warnings.append("UNREADABLE")
        else:
            status = ExtractionStatus.SUCCESS

        return ExtractionResponse(
            request_id=req.request_id,
            prescription_id=req.prescription_id,
            status=status,
            data=ExtractionData(medications=meds),
            warnings=list(dict.fromkeys(warnings)),
            requires_pharmacist_review=True,
            processing_time_ms=int((time.perf_counter() - t0) * 1000),
        )
