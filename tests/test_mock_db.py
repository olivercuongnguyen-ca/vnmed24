"""Run only on the dedicated mock-test tmpfs PostgreSQL, never the demo DB."""
import os
from concurrent.futures import ThreadPoolExecutor
from datetime import date, datetime, time
from threading import Barrier

import pytest

if os.getenv("POSTGRES_HOST") != "mock-test" or os.getenv("POSTGRES_DB") != "vnmed24_test":
    pytest.skip("Requires compose.mock.yaml check service", allow_module_level=True)

from app.mock_db import catalog, guard
from app.mock_db.__main__ import connect
from app.mock_db.inventory import allocate, one, restock
from app.mock_db.seed import ZONE, confirm, seed
from app.mock_db.verify import verify

DAY = date(2026, 12, 24)
AT = datetime.combine(DAY, time(17), ZONE)


@pytest.fixture
def db():
    with connect() as conn:
        with conn.transaction(force_rollback=True):
            yield conn


def test_refuse_cloud(monkeypatch):
    monkeypatch.setenv("DB_TARGET", "supabase")
    with pytest.raises(ValueError):
        guard()


def test_replay_after_replenishment(db):
    data = catalog.load()
    report = data[0]
    assert report["rows"] == 45637
    assert report["accepted"] + sum(report["rejected"].values()) == 40389
    run = catalog.store(db, data)
    code = one(db, "SELECT sku_code FROM mock_stock WHERE available=0 AND NOT expired_only LIMIT 1")
    assert restock(db, code, 12, "repeat")["after"] == 12
    assert restock(db, code, 12, "repeat")["replay"]
    with pytest.raises(ValueError):
        restock(db, code, 13, "repeat")
    with pytest.raises(ValueError):
        restock(db, code, -1, "negative")
    assert not seed(db, run, "demo", 42, DAY)
    assert verify(db)["restocks"] == 1
    with pytest.raises(ValueError):
        seed(db, run, "full", 42, DAY)


def test_fefo(db):
    sku = one(db, "SELECT sku_id FROM mock_stock WHERE available>100 AND reserved=0 LIMIT 1")
    db.execute("UPDATE inventory_batches SET quantity_on_hand=3 WHERE sku_id=%s", (sku,))
    plan = allocate(db, sku, 5, DAY)
    earliest = one(db, "SELECT id FROM inventory_batches WHERE sku_id=%s ORDER BY expiry_date,id", sku)
    assert plan[0] == (earliest, 3) and plan[1][1] == 2
    db.execute("UPDATE inventory_batches SET status='BLOCKED' WHERE id=%s", (earliest,))
    assert allocate(db, sku, 1, DAY)[0][0] != earliest
    expired = one(db, "SELECT sku_id FROM mock_stock WHERE expired_only LIMIT 1")
    with pytest.raises(ValueError):
        allocate(db, expired, 1, DAY)


def test_price_snapshot_and_audit(db):
    assert verify(db)["orders"] == 200
    old = one(db, "SELECT sum(total_vnd) FROM mock_orders")
    db.execute("UPDATE medicine_prices SET selling_price=selling_price+100")
    assert one(db, "SELECT sum(total_vnd) FROM mock_orders") == old
    with pytest.raises(ValueError, match="price"):
        verify(db)


def test_shortage_rolls_back_entire_order(db):
    rx, quote, buyer = db.execute("""SELECT p.id,q.id,p.owner_id FROM quotes q
        JOIN prescriptions p ON p.id=q.prescription_id WHERE q.state='SENT' LIMIT 1""").fetchone()
    db.execute("""UPDATE quote_items SET quantity=999999 WHERE quote_id=%s
        AND sku_id=(SELECT max(sku_id) FROM quote_items WHERE quote_id=%s)""", (quote,quote))
    before = one(db,"SELECT sum(reserved) FROM mock_stock")
    with pytest.raises(ValueError, match="Insufficient"):
        confirm(db, rx, quote, buyer, AT)
    assert one(db,"SELECT sum(reserved) FROM mock_stock") == before
    assert one(db,"SELECT count(*) FROM orders") == 200
    assert one(db,"SELECT state FROM quotes WHERE id=%s", quote) == "SENT"


def test_last_unit():
    # Use committed rows so both connections see the same final unit.
    with connect() as setup:
        sku = one(setup, "SELECT sku_id FROM mock_stock WHERE available BETWEEN 1 AND 10 ORDER BY sku_id")
        original = setup.execute("""SELECT id,quantity_on_hand FROM inventory_batches
            WHERE sku_id=%s ORDER BY id""", (sku,)).fetchall()
        setup.execute("UPDATE inventory_batches SET quantity_on_hand=(id=%s)::int WHERE sku_id=%s",
                      (original[0][0],sku))
    barrier = Barrier(2)

    def compete():
        with connect() as conn:
            conn.execute("SET LOCAL lock_timeout='5s'")
            barrier.wait(timeout=10)
            try:
                plan = allocate(conn, sku, 1, DAY)
            except ValueError:
                return False
            conn.execute("UPDATE inventory_batches SET quantity_reserved=1 WHERE id=%s", (plan[0][0],))
            return True

    try:
        with ThreadPoolExecutor(2) as pool:
            results = [pool.submit(compete) for _ in range(2)]
            assert sorted(f.result() for f in results) == [False, True]
    finally:
        with connect() as cleanup:
            for batch, qty in original:
                cleanup.execute("""UPDATE inventory_batches SET quantity_on_hand=%s,
                    quantity_reserved=0 WHERE id=%s""", (qty,batch))
            verify(cleanup)
