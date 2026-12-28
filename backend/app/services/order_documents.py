"""Render bounded pages locally. Preserve the uploaded original for review."""

from io import BytesIO
from threading import Lock

import pypdfium2 as pdfium
from fastapi import HTTPException
from PIL import Image, ImageOps
from app.services.ai.factory import get_prescription_reader

_pdf_lock = Lock()


def png(image):
    if image.width * image.height > 20_000_000:
        raise HTTPException(413, "Ảnh vượt giới hạn điểm ảnh.")
    out = BytesIO()
    ImageOps.exif_transpose(image).convert("RGB").save(out, "PNG")
    return out.getvalue()


def pages(raw, mime):
    if mime != "application/pdf":
        with Image.open(BytesIO(raw)) as img:
            if getattr(img, "n_frames", 1) != 1:
                raise HTTPException(422, "Cần ảnh tĩnh.")
            yield png(img)
        return
    with _pdf_lock:
        doc = pdfium.PdfDocument(raw)
        count = len(doc)
        if not 1 <= count <= 10:
            doc.close()
            raise HTTPException(422, "Cần PDF từ 1 tới 10 trang.")
    try:
        for i in range(count):
            with _pdf_lock:
                page = doc[i]
                w, h = page.get_size()
                scale = min(2, 3000 / max(w, h))
                data = png(page.render(scale=scale).to_pil())
                page.close()
            yield data
    finally:
        with _pdf_lock:
            doc.close()


def extract(raw, mime):
    reader = get_prescription_reader()
    lines = []
    try:
        for page, data in enumerate(pages(raw, mime), 1):
            result = reader.parse(data, "image/png")
            if not result.items:
                raise HTTPException(422, "Trang không có dòng thuốc.")
            lines.extend(dict(item.model_dump(), page=page) for item in result.items)
    except (
        ValueError,
        OSError,
        pdfium.PdfiumError,
        Image.DecompressionBombError,
    ) as exc:
        raise HTTPException(422, "Không đọc được chứng từ.") from exc
    return lines
