"""SQLAlchemy Core repository skeleton for orders with row-locking helpers."""
from typing import Any

from sqlalchemy import Connection, text


def get_by_id(conn: Connection, order_id: int) -> dict[str, Any] | None:
    row = conn.execute(
        text("""
            SELECT id, buyer_id, file_object_key, file_mime_type, status,
                   total_amount, revision, idempotency_key, reject_reason,
                   created_at, updated_at
            FROM orders
            WHERE id = :order_id
        """),
        {"order_id": order_id},
    ).mappings().first()
    return dict(row) if row is not None else None


def get_by_id_for_update(conn: Connection, order_id: int) -> dict[str, Any] | None:
    """Lock an order row inside the caller's transaction using SELECT ... FOR UPDATE."""
    row = conn.execute(
        text("""
            SELECT id, buyer_id, file_object_key, file_mime_type, status,
                   total_amount, revision, idempotency_key, reject_reason,
                   created_at, updated_at
            FROM orders
            WHERE id = :order_id
            FOR UPDATE
        """),
        {"order_id": order_id},
    ).mappings().first()
    return dict(row) if row is not None else None


def list_by_buyer(conn: Connection, buyer_id: int) -> list[dict[str, Any]]:
    rows = conn.execute(
        text("""
            SELECT id, buyer_id, status, total_amount, revision, created_at, updated_at
            FROM orders
            WHERE buyer_id = :buyer_id
            ORDER BY id DESC
        """),
        {"buyer_id": buyer_id},
    ).mappings().all()
    return [dict(row) for row in rows]


def list_by_status(conn: Connection, status: str | None = None) -> list[dict[str, Any]]:
    if status is None:
        rows = conn.execute(
            text("""
                SELECT id, buyer_id, status, total_amount, revision, created_at, updated_at
                FROM orders
                ORDER BY id DESC
            """)
        ).mappings().all()
    else:
        rows = conn.execute(
            text("""
                SELECT id, buyer_id, status, total_amount, revision, created_at, updated_at
                FROM orders
                WHERE status = :status
                ORDER BY id DESC
            """),
            {"status": status},
        ).mappings().all()
    return [dict(row) for row in rows]
