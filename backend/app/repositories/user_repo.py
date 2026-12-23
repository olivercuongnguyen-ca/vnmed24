"""SQLAlchemy Core repository for users and user_sessions."""
from datetime import datetime
from typing import Any

from sqlalchemy import Connection, text


def get_user_by_id(conn: Connection, user_id: int) -> dict[str, Any] | None:
    row = conn.execute(
        text("""
            SELECT id, username, display_name, role, created_at
            FROM users
            WHERE id = :user_id
        """),
        {"user_id": user_id},
    ).mappings().first()
    return dict(row) if row is not None else None


def get_user_by_username(conn: Connection, username: str) -> dict[str, Any] | None:
    row = conn.execute(
        text("""
            SELECT id, username, display_name, role, created_at
            FROM users
            WHERE username = :username
        """),
        {"username": username},
    ).mappings().first()
    return dict(row) if row is not None else None


def create_session(
    conn: Connection,
    *,
    user_id: int,
    token_hash: str,
    expires_at: datetime,
) -> dict[str, Any]:
    row = conn.execute(
        text("""
            INSERT INTO user_sessions (user_id, token_hash, expires_at)
            VALUES (:user_id, :token_hash, :expires_at)
            RETURNING id, user_id, token_hash, created_at, expires_at, revoked_at
        """),
        {"user_id": user_id, "token_hash": token_hash, "expires_at": expires_at},
    ).mappings().one()
    return dict(row)


def get_active_session_with_user(conn: Connection, token_hash: str) -> dict[str, Any] | None:
    row = conn.execute(
        text("""
            SELECT s.id AS session_id,
                   s.expires_at,
                   u.id,
                   u.username,
                   u.display_name,
                   u.role,
                   u.created_at
            FROM user_sessions s
            JOIN users u ON u.id = s.user_id
            WHERE s.token_hash = :token_hash
              AND s.revoked_at IS NULL
              AND s.expires_at > now()
        """),
        {"token_hash": token_hash},
    ).mappings().first()
    return dict(row) if row is not None else None


def revoke_session_by_token_hash(conn: Connection, token_hash: str) -> bool:
    result = conn.execute(
        text("""
            UPDATE user_sessions
            SET revoked_at = now()
            WHERE token_hash = :token_hash
              AND revoked_at IS NULL
        """),
        {"token_hash": token_hash},
    )
    return result.rowcount > 0
