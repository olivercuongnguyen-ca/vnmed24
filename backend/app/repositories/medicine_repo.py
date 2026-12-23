"""SQLAlchemy Core repository skeleton for internal medicines inventory."""
from typing import Any

from sqlalchemy import Connection, text


def list_active(conn: Connection) -> list[dict[str, Any]]:
    rows = conn.execute(
        text("""
            SELECT id, code, brand_name, active_ingredient, dosage_form, unit,
                   listed_price, cost_price, stock_quantity, is_active, updated_at
            FROM medicines
            WHERE is_active = true
            ORDER BY id
        """)
    ).mappings().all()
    return [dict(row) for row in rows]


def get_by_id(conn: Connection, medicine_id: int) -> dict[str, Any] | None:
    row = conn.execute(
        text("""
            SELECT id, code, brand_name, active_ingredient, dosage_form, unit,
                   listed_price, cost_price, stock_quantity, is_active, updated_at
            FROM medicines
            WHERE id = :medicine_id
        """),
        {"medicine_id": medicine_id},
    ).mappings().first()
    return dict(row) if row is not None else None


def get_by_code(conn: Connection, code: str) -> dict[str, Any] | None:
    row = conn.execute(
        text("""
            SELECT id, code, brand_name, active_ingredient, dosage_form, unit,
                   listed_price, cost_price, stock_quantity, is_active, updated_at
            FROM medicines
            WHERE code = :code
        """),
        {"code": code},
    ).mappings().first()
    return dict(row) if row is not None else None


def lock_by_ids(conn: Connection, medicine_ids: list[int]) -> list[dict[str, Any]]:
    """Lock target medicine rows in deterministic ID order to prevent deadlocks."""
    if not medicine_ids:
        return []
    rows = conn.execute(
        text("""
            SELECT id, code, brand_name, active_ingredient, dosage_form, unit,
                   listed_price, cost_price, stock_quantity, is_active, updated_at
            FROM medicines
            WHERE id = ANY(:medicine_ids)
            ORDER BY id
            FOR UPDATE
        """),
        {"medicine_ids": sorted(set(medicine_ids))},
    ).mappings().all()
    return [dict(row) for row in rows]
