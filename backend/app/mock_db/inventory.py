"""Inventory changes are committed together with their business transaction."""
from datetime import timedelta


def one(db, sql, *args):
    return db.execute(sql, args).fetchone()[0]


def allocate(db, sku, quantity, day):
    if quantity <= 0:
        raise ValueError("Quantity must be positive")
    batches = db.execute("""
        SELECT id, quantity_on_hand-quantity_reserved FROM inventory_batches
        WHERE sku_id=%s AND status='ACTIVE' AND manufactured_date<=%s AND expiry_date>%s
          AND quantity_on_hand>quantity_reserved
        ORDER BY expiry_date,id FOR UPDATE""", (sku, day, day))
    plan = []
    for batch, free in batches:
        take = min(quantity, free)
        plan.append((batch, take))
        quantity -= take
        if not quantity:
            return plan
    raise ValueError("Insufficient stock")


def movement(db, batch, reservation, kind, qty, at):
    db.execute("""INSERT INTO stock_movements
        (batch_id,reservation_id,kind,quantity,request_id,created_at)
        VALUES (%s,%s,%s,%s,%s,%s)""",
        (batch, reservation, kind, qty, f"{kind}:{reservation}", at))


def reserve(db, item, sku, quantity, at):
    for batch, qty in allocate(db, sku, quantity, at.date()):
        rid = one(db, """INSERT INTO inventory_reservations
            (order_item_id,batch_id,sku_id,quantity,status)
            VALUES (%s,%s,%s,%s,'RESERVED') RETURNING id""", item, batch, sku, qty)
        db.execute("UPDATE inventory_batches SET quantity_reserved=quantity_reserved+%s WHERE id=%s",
                   (qty, batch))
        movement(db, batch, rid, "RESERVE", qty, at)


def finish(db, order, issue, at):
    rows = db.execute("""SELECT r.id,r.batch_id,r.quantity,b.status,b.expiry_date
        FROM inventory_reservations r JOIN order_items i ON i.id=r.order_item_id
        JOIN inventory_batches b ON b.id=r.batch_id
        WHERE i.order_id=%s AND r.status='RESERVED'
        ORDER BY b.sku_id,b.expiry_date,b.id FOR UPDATE OF r,b""", (order,)).fetchall()
    for rid, batch, qty, status, expiry in rows:
        if issue and (status != "ACTIVE" or expiry <= at.date()):
            raise ValueError("Blocked or expired batch")
        db.execute("""UPDATE inventory_batches SET quantity_reserved=quantity_reserved-%s,
            quantity_on_hand=quantity_on_hand-%s WHERE id=%s""", (qty, qty if issue else 0, batch))
        db.execute("UPDATE inventory_reservations SET status=%s WHERE id=%s",
                   ("ISSUED" if issue else "RELEASED", rid))
        movement(db, batch, rid, "ISSUE" if issue else "RELEASE", qty, at)


def restock(db, code, qty, request):
    if qty <= 0 or not request.strip():
        raise ValueError("Positive quantity and request ID required")
    token = "RESTOCK:" + request
    db.execute("SELECT pg_advisory_xact_lock(hashtextextended(%s,0))", (token,))
    row = db.execute("""SELECT s.id,w.id,w.as_of,p.cost_price
        FROM medicine_skus s JOIN medicine_prices p ON p.sku_id=s.id CROSS JOIN warehouses w
        WHERE s.sku_code=%s AND s.is_sellable AND p.effective_to IS NULL FOR UPDATE OF s""",
        (code,)).fetchone()
    if not row:
        raise ValueError("Unknown or inactive SKU")
    sku, warehouse, today, price = row
    before = one(db, "SELECT available FROM mock_stock WHERE sku_id=%s", sku)
    old = db.execute("""SELECT b.sku_id,m.quantity FROM stock_movements m
        JOIN inventory_batches b ON b.id=m.batch_id WHERE request_id=%s""", (token,)).fetchone()
    if old and old != (sku, qty):
        raise ValueError("Request ID reused with different data")
    if not old:
        batch = one(db, """INSERT INTO inventory_batches(warehouse_id,sku_id,batch_number,
            manufactured_date,expiry_date,quantity_on_hand,unit_cost)
            VALUES (%s,%s,%s,%s,%s,%s,%s) RETURNING id""",
            warehouse, sku, token, today, today + timedelta(days=730), qty, price)
        db.execute("""INSERT INTO stock_movements(batch_id,kind,quantity,request_id,created_at)
            VALUES (%s,'RESTOCK',%s,%s,now())""", (batch, qty, token))
    return dict(sku=code, before=before, after=one(db,
        "SELECT available FROM mock_stock WHERE sku_id=%s", sku), replay=bool(old))
