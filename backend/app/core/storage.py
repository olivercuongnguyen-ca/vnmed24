"""Local filesystem storage adapter for prescription images and PDFs."""
from pathlib import Path
import re
from uuid import uuid4

from app.core.config import get_settings
from app.core.exceptions import NotFoundError, UnprocessableEntityError, UnsupportedMediaTypeError

ALLOWED_MIME_TYPES: dict[str, str] = {
    "image/jpeg": ".jpg",
    "image/png": ".png",
    "image/webp": ".webp",
    "application/pdf": ".pdf",
}

_OBJECT_KEY_PATTERN = re.compile(r"^[0-9a-f]{32}\.(jpg|png|webp|pdf)$")


def _matches_magic_bytes(mime_type: str, content: bytes) -> bool:
    if mime_type == "image/jpeg":
        return content.startswith(b"\xff\xd8\xff")
    if mime_type == "image/png":
        return content.startswith(b"\x89PNG\r\n\x1a\n")
    if mime_type == "image/webp":
        return len(content) >= 12 and content[:4] == b"RIFF" and content[8:12] == b"WEBP"
    if mime_type == "application/pdf":
        return content.startswith(b"%PDF-")
    return False


class LocalStorageAdapter:
    """Stores validated image (JPEG/PNG/WEBP) and PDF files under IMAGE_DIR using UUID keys."""

    def __init__(self, base_dir: Path | None = None, max_upload_mb: int | None = None) -> None:
        settings = get_settings()
        self.base_dir = (base_dir or settings.image_dir).resolve()
        self.max_upload_mb = max_upload_mb if max_upload_mb is not None else settings.max_upload_mb
        self.base_dir.mkdir(parents=True, exist_ok=True)

    @property
    def max_upload_bytes(self) -> int:
        return self.max_upload_mb * 1024 * 1024

    def save(self, content: bytes, content_type: str) -> tuple[str, str]:
        normalized_mime = (content_type or "").split(";", 1)[0].strip().lower()
        ext = ALLOWED_MIME_TYPES.get(normalized_mime)
        if ext is None:
            raise UnsupportedMediaTypeError(
                message="Chỉ hỗ trợ tệp ảnh (JPEG, PNG, WEBP) hoặc PDF.",
                details={"allowed_mime_types": sorted(ALLOWED_MIME_TYPES)},
            )
        if not content:
            raise UnprocessableEntityError(message="Tệp tải lên rỗng.", code="EMPTY_FILE")
        if len(content) > self.max_upload_bytes:
            raise UnprocessableEntityError(
                message=f"Dung lượng tệp vượt quá giới hạn {self.max_upload_mb} MB.",
                code="FILE_TOO_LARGE",
                details={"max_upload_mb": self.max_upload_mb},
            )
        if not _matches_magic_bytes(normalized_mime, content):
            raise UnsupportedMediaTypeError(
                message="Nội dung tệp không khớp với định dạng khai báo.",
                details={"declared_mime_type": normalized_mime},
            )

        object_key = f"{uuid4().hex}{ext}"
        target_path = self.base_dir / object_key
        target_path.write_bytes(content)
        return object_key, normalized_mime

    def resolve_path(self, object_key: str) -> Path:
        if not _OBJECT_KEY_PATTERN.fullmatch(object_key or ""):
            raise NotFoundError(message="Không tìm thấy tệp đơn thuốc.", code="DOCUMENT_NOT_FOUND")
        resolved = (self.base_dir / object_key).resolve()
        if resolved.parent != self.base_dir:
            raise NotFoundError(message="Không tìm thấy tệp đơn thuốc.", code="DOCUMENT_NOT_FOUND")
        if not resolved.is_file():
            raise NotFoundError(message="Không tìm thấy tệp đơn thuốc.", code="DOCUMENT_NOT_FOUND")
        return resolved

    def read(self, object_key: str) -> bytes:
        return self.resolve_path(object_key).read_bytes()

    def delete(self, object_key: str) -> None:
        self.resolve_path(object_key).unlink()
