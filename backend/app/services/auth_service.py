"""Authentication and session lifecycle service."""
from datetime import datetime, timedelta, timezone

from app.core.config import get_settings
from app.core.db import get_connection, transaction
from app.core.exceptions import UnauthorizedError
from app.core.security import generate_session_token, hash_session_token
from app.repositories import user_repo
from app.schemas.session import UserRead


def login_by_username(username: str) -> tuple[str, UserRead, datetime]:
    normalized = (username or "").strip()
    if not normalized:
        raise UnauthorizedError("Tên đăng nhập không được để trống.")

    settings = get_settings()
    expires_at = datetime.now(timezone.utc) + timedelta(hours=settings.session_ttl_hours)
    raw_token = generate_session_token()
    token_hash = hash_session_token(raw_token)

    with transaction() as conn:
        user_row = user_repo.get_user_by_username(conn, normalized)
        if user_row is None:
            raise UnauthorizedError("Tài khoản không tồn tại.")
        user_repo.create_session(
            conn,
            user_id=user_row["id"],
            token_hash=token_hash,
            expires_at=expires_at,
        )

    return raw_token, UserRead.model_validate(user_row), expires_at


def authenticate_session(raw_token: str | None) -> UserRead:
    if not raw_token:
        raise UnauthorizedError("Chưa đăng nhập.")

    token_hash = hash_session_token(raw_token)
    with get_connection() as conn:
        record = user_repo.get_active_session_with_user(conn, token_hash)
    if record is None:
        raise UnauthorizedError("Phiên đăng nhập không hợp lệ hoặc đã hết hạn.")

    return UserRead(
        id=record["id"],
        username=record["username"],
        display_name=record["display_name"],
        role=record["role"],
        created_at=record["created_at"],
    )


def logout_session(raw_token: str | None) -> bool:
    if not raw_token:
        return False
    token_hash = hash_session_token(raw_token)
    with transaction() as conn:
        return user_repo.revoke_session_by_token_hash(conn, token_hash)
