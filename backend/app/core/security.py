"""Session token generation, hashing, and HttpOnly cookie helpers."""
import hashlib
import secrets

from fastapi import Response

from app.core.config import Settings, get_settings


def generate_session_token() -> str:
    return secrets.token_urlsafe(32)


def hash_session_token(raw_token: str) -> str:
    return hashlib.sha256(raw_token.encode("utf-8")).hexdigest()


def set_session_cookie(response: Response, raw_token: str, settings: Settings | None = None) -> None:
    cfg = settings or get_settings()
    response.set_cookie(
        key=cfg.session_cookie_name,
        value=raw_token,
        httponly=True,
        samesite="lax",
        path="/",
        max_age=cfg.session_ttl_hours * 3600,
        secure=cfg.cookie_secure,
    )


def clear_session_cookie(response: Response, settings: Settings | None = None) -> None:
    cfg = settings or get_settings()
    response.delete_cookie(
        key=cfg.session_cookie_name,
        path="/",
        samesite="lax",
        httponly=True,
        secure=cfg.cookie_secure,
    )
