"""Foundation schema, seed idempotency, health check, and DB constraint tests (v2)."""
import pytest
from fastapi.testclient import TestClient
from sqlalchemy import text
from sqlalchemy.exc import IntegrityError

from app.core.db import engine
from app.main import app
from app.seed_demo import seed

EXPECTED_V2_TABLES = {
    "users",
    "user_sessions",
    "medicines",
    "partners",
    "orders",
    "order_items",
    "order_events",
    "inventory_transactions",
    "return_requests",
    "knowledge_documents",
    "knowledge_chunks",
}


@pytest.fixture(autouse=True)
def isolated_db():
    assert engine.url.database == "vnmed24_test"


def test_v2_tables_and_seed_idempotency():
    seed()
    seed()

    with engine.connect() as db:
        tables = set(
            db.scalars(
                text("""
                    SELECT table_name
                    FROM information_schema.tables
                    WHERE table_schema = 'public'
                      AND table_name <> 'alembic_version'
                """)
            ).all()
        )
        assert tables == EXPECTED_V2_TABLES
        assert db.scalar(text("SELECT count(*) FROM users")) == 3
        assert db.scalar(text("SELECT count(*) FROM medicines")) == 10
        assert db.scalar(text("SELECT count(*) FROM partners")) == 4
        assert db.scalar(text("SELECT count(*) FROM orders")) == 0
        assert db.scalar(text("SELECT count(*) FROM knowledge_documents")) == 0
        assert db.scalar(text("SELECT count(*) FROM knowledge_chunks")) == 0

    client = TestClient(app)
    response = client.get("/api/v1/health")
    assert response.status_code == 200
    assert response.json() == {
        "database": True,
        "storage": True,
        "medicines": 10,
        "documents": 0,
        "chunks": 0,
    }
    assert client.get("/storage/prescriptions/private.jpg").status_code == 404


@pytest.mark.parametrize(
    "sql",
    [
        "INSERT INTO users (username, display_name, role) VALUES ('bad', 'Bad', 'ADMIN')",
        "INSERT INTO knowledge_chunks (document_id, chunk_index, section_title, content) VALUES (-1, 0, 'usage', 'x')",
        "INSERT INTO medicines (code, brand_name, active_ingredient, dosage_form, unit, listed_price, cost_price, stock_quantity) VALUES ('NEG', 'X', 'Y', 'Viên', 'viên', -1, 100, 1)",
    ],
)
def test_invalid_data_constraints(sql):
    with pytest.raises(IntegrityError), engine.begin() as db:
        db.execute(text(sql))


def test_order_idempotency_key_partial_unique():
    seed()
    with engine.begin() as db:
        buyer_id = db.scalar(text("SELECT id FROM users WHERE role = 'BUYER' LIMIT 1"))
        # Multiple NULL idempotency keys are allowed.
        db.execute(
            text("""
                INSERT INTO orders (buyer_id, file_object_key, file_mime_type, idempotency_key)
                VALUES (:buyer_id, 'key-null-1.jpg', 'image/jpeg', NULL),
                       (:buyer_id, 'key-null-2.jpg', 'image/jpeg', NULL)
            """),
            {"buyer_id": buyer_id},
        )
        # Duplicate non-NULL idempotency key is rejected.
        db.execute(
            text("""
                INSERT INTO orders (buyer_id, file_object_key, file_mime_type, idempotency_key)
                VALUES (:buyer_id, 'key-idem-1.jpg', 'image/jpeg', 'idem-abc')
            """),
            {"buyer_id": buyer_id},
        )
        with pytest.raises(IntegrityError), db.begin_nested():
            db.execute(
                text("""
                    INSERT INTO orders (buyer_id, file_object_key, file_mime_type, idempotency_key)
                    VALUES (:buyer_id, 'key-idem-2.jpg', 'image/jpeg', 'idem-abc')
                """),
                {"buyer_id": buyer_id},
            )
        db.rollback()


def test_inventory_transaction_sign_constraint():
    seed()
    with engine.begin() as db:
        buyer_id = db.scalar(text("SELECT id FROM users WHERE role = 'BUYER' LIMIT 1"))
        actor_id = db.scalar(text("SELECT id FROM users WHERE role = 'PHARMACIST' LIMIT 1"))
        medicine_id = db.scalar(text("SELECT id FROM medicines LIMIT 1"))
        order_id = db.scalar(
            text("""
                INSERT INTO orders (buyer_id, file_object_key, file_mime_type)
                VALUES (:buyer_id, 'inv-test.jpg', 'image/jpeg')
                RETURNING id
            """),
            {"buyer_id": buyer_id},
        )
        # DISPATCH must be negative; RETURN_APPROVED must be positive.
        with pytest.raises(IntegrityError), db.begin_nested():
            db.execute(
                text("""
                    INSERT INTO inventory_transactions (medicine_id, order_id, delta_qty, reason, actor_id)
                    VALUES (:medicine_id, :order_id, 5, 'DISPATCH', :actor_id)
                """),
                {"medicine_id": medicine_id, "order_id": order_id, "actor_id": actor_id},
            )
        with pytest.raises(IntegrityError), db.begin_nested():
            db.execute(
                text("""
                    INSERT INTO inventory_transactions (medicine_id, order_id, delta_qty, reason, actor_id)
                    VALUES (:medicine_id, :order_id, -5, 'RETURN_APPROVED', :actor_id)
                """),
                {"medicine_id": medicine_id, "order_id": order_id, "actor_id": actor_id},
            )
        db.execute(
            text("""
                INSERT INTO inventory_transactions (medicine_id, order_id, delta_qty, reason, actor_id)
                VALUES (:medicine_id, :order_id, -2, 'DISPATCH', :actor_id),
                       (:medicine_id, :order_id, 2, 'RETURN_APPROVED', :actor_id)
            """),
            {"medicine_id": medicine_id, "order_id": order_id, "actor_id": actor_id},
        )
        db.rollback()


def test_order_items_partner_price_cap_db_constraint():
    seed()
    with engine.begin() as db:
        buyer_id = db.scalar(text("SELECT id FROM users WHERE role = 'BUYER' LIMIT 1"))
        order_id = db.scalar(
            text("""
                INSERT INTO orders (buyer_id, file_object_key, file_mime_type)
                VALUES (:buyer_id, 'cap-test.jpg', 'image/jpeg')
                RETURNING id
            """),
            {"buyer_id": buyer_id},
        )
        # Missing partner_cost_price when medicine_id IS NULL and PRICED must fail.
        with pytest.raises(IntegrityError), db.begin_nested():
            db.execute(
                text("""
                    INSERT INTO order_items (
                        order_id, medicine_id, drug_name, quantity, supply_source,
                        pricing_status, partner_cost_price, unit_price, line_total
                    )
                    VALUES (:order_id, NULL, 'Thuốc ngoài danh mục', 1, 'PARTNER', 'PRICED', NULL, 10000, 10000)
                """),
                {"order_id": order_id},
            )
        # Exceeding floor(10000 * 1.30) = 13000 must fail.
        with pytest.raises(IntegrityError), db.begin_nested():
            db.execute(
                text("""
                    INSERT INTO order_items (
                        order_id, medicine_id, drug_name, quantity, supply_source,
                        pricing_status, partner_cost_price, unit_price, line_total
                    )
                    VALUES (:order_id, NULL, 'Thuốc ngoài danh mục', 1, 'PARTNER', 'PRICED', 10000, 13001, 13001)
                """),
                {"order_id": order_id},
            )
        # Exact cap floor(10000 * 1.30) = 13000 must succeed.
        db.execute(
            text("""
                INSERT INTO order_items (
                    order_id, medicine_id, drug_name, quantity, supply_source,
                    pricing_status, partner_cost_price, unit_price, line_total
                )
                VALUES (:order_id, NULL, 'Thuốc ngoài danh mục', 1, 'PARTNER', 'PRICED', 10000, 13000, 13000)
            """),
            {"order_id": order_id},
        )
        db.rollback()
