"""Application configuration loaded dynamically from environment variables."""
from dataclasses import dataclass
import os
from pathlib import Path


@dataclass(frozen=True)
class Settings:
    image_dir: Path
    session_ttl_hours: int
    ai_provider_mode: str
    max_upload_mb: int
    session_cookie_name: str
    cookie_secure: bool


def get_settings() -> Settings:
    return Settings(
        image_dir=Path(os.getenv("IMAGE_DIR", "/storage/prescriptions")),
        session_ttl_hours=int(os.getenv("SESSION_TTL_HOURS", "24")),
        ai_provider_mode=os.getenv("AI_PROVIDER_MODE", "mock").strip().lower(),
        max_upload_mb=int(os.getenv("MAX_UPLOAD_MB", "10")),
        session_cookie_name=os.getenv("SESSION_COOKIE_NAME", "vnmed24_session"),
        cookie_secure=os.getenv("COOKIE_SECURE", "false").strip().lower() in {"1", "true", "yes"},
    )
