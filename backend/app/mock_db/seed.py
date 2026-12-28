from datetime import datetime, time, timedelta, timezone

from psycopg.types.json import Jsonb

from .catalog import copy, digest
from .inventory import finish, one, reserve

# SKUs, buyers, prescriptions, quotes, confirmed, preparing, shipping, completed, cancelled
PROFILES = {
    "small": (50, 5, 15, 13, 1, 2, 2, 4, 1),
    "demo": (1000, 100, 300, 250, 25, 35, 40, 85, 15),
    "full": (None, 500, 1500, 1250, 125, 175, 200, 425, 75),
}
STATES = ("CONFIRMED", "PREPARING", "DELIVERING", "DELIVERED", "CANCELLED")
ZONE = timezone(timedelta(hours=7))


def stock(db, warehouse, day, products):
    lots = []
    size = len(products)
    for i, (sku, code, cost, *_) in enumerate(products):
        pct = i * 100 // size
        count = 2 + i % 2
        for j in range(count):
            if pct < 65:
                qty = 2 if j == 0 else 150
            elif pct < 80:
                qty = 1 + i % 3
            elif pct < 90:
                qty = 0
            else:
                qty = 25
            days = 180 + 120*j
            if pct >= 95:
                days = -20 - j
            elif pct >= 90 and not j:
                days = 15
            lots.append((warehouse, sku, f"LOT-{code}-{j}", day - timedelta(days=360),
                         day + timedelta(days=days), qty, cost))
    copy(db, """inventory_batches(warehouse_id,sku_id,batch_number,manufactured_date,
            expiry_date,quantity_on_hand,unit_cost)""", lots)
    db.execute("""INSERT INTO stock_movements(batch_id,kind,quantity,request_id,created_at)
        SELECT id,'OPENING',quantity_on_hand,batch_number,%s
        FROM inventory_batches WHERE quantity_on_hand>0 ORDER BY id""",
        (datetime.combine(day - timedelta(days=90), time(8), ZONE),))


def confirm(db, rx, quote, buyer, at):
    # Lock the quote first. If any line fails, undo the entire confirmation.
    with db.transaction():
        state = one(db, "SELECT state FROM quotes WHERE id=%s AND prescription_id=%s FOR UPDATE",
                    quote, rx)
        if state == "ACCEPTED":
            return one(db, "SELECT id FROM orders WHERE quote_id=%s", quote)
        if state != "SENT" or not one(db, """SELECT EXISTS(SELECT 1 FROM prescriptions p
            JOIN quotes q ON q.prescription_id=p.id AND q.revision=p.revision
            WHERE q.id=%s AND p.owner_id=%s AND p.state='APPROVED')""", quote, buyer):
            raise ValueError("Quote not eligible")
        order = one(db, """INSERT INTO orders(prescription_id,quote_id,created_at)
            VALUES (%s,%s,%s) RETURNING id""", rx, quote, at)
        lines = db.execute("""INSERT INTO order_items(order_id,quote_item_id,sku_id,name,strength,
            form,packaging,unit,quantity,unit_price)
            SELECT %s,q.id,s.id,m.name,m.strength,m.form,s.packaging,q.unit,q.quantity,q.unit_price
            FROM quote_items q JOIN medicine_skus s ON s.id=q.sku_id JOIN medicines m ON m.id=s.medicine_id
            WHERE q.quote_id=%s AND q.available ORDER BY s.id,q.id RETURNING id,sku_id,quantity""",
            (order, quote)).fetchall()
        if not lines or len(lines) != one(db, "SELECT count(*) FROM quote_items WHERE quote_id=%s", quote):
            raise ValueError("Incomplete quote")
        for item, sku, qty in sorted(lines, key=lambda line: line[1]):
            reserve(db, item, sku, qty, at)
        db.execute("UPDATE quotes SET state='ACCEPTED' WHERE id=%s", (quote,))
        db.execute("""INSERT INTO order_events(order_id,actor_id,next_status,created_at)
            VALUES (%s,%s,'CONFIRMED',%s)""", (order, buyer, at))
        return order


def timeline(db, order, target, buyer, pharmacist, at, number):
    steps = ["CONFIRMED", "CANCELLED"] if target == "CANCELLED" else STATES[:STATES.index(target)+1]
    for i, (prev, state) in enumerate(zip(steps, steps[1:]), 1):
        when = at + timedelta(hours=i)
        if state in ("DELIVERING", "CANCELLED"):
            finish(db, order, state == "DELIVERING", when)
        actor = buyer if state == "CANCELLED" else pharmacist
        db.execute("""INSERT INTO order_events(order_id,actor_id,previous_status,next_status,created_at)
            VALUES (%s,%s,%s,%s,%s)""", (order, actor, prev, state, when))
        db.execute("UPDATE orders SET status=%s WHERE id=%s", (state, order))
    if "PREPARING" in steps:
        db.execute("""INSERT INTO shipments(order_id,tracking_code,recipient_name,recipient_phone,
            recipient_address,estimated_delivery_at,shipped_at,delivered_at)
            VALUES (%s,%s,%s,%s,%s,%s,%s,%s)""",
            (order, f"MOCK-{number:05}", f"Khách mẫu {buyer}", f"TEST-{buyer:06}",
             f"Nhà {buyer}, đường Mô Phỏng, phường Thử Nghiệm", at+timedelta(hours=6),
             at+timedelta(hours=2) if "DELIVERING" in steps else None,
             at+timedelta(hours=3) if "DELIVERED" in steps else None))


def prescription(db, number, products, buyer, pharmacist, at, state, quote_state):
    rx = one(db, """INSERT INTO prescriptions(owner_id,state,created_at)
        VALUES (%s,%s,%s) RETURNING id""", buyer, state, at)
    image = one(db, """INSERT INTO prescription_images(prescription_id,revision,object_key,created_at)
        VALUES (%s,1,%s,%s) RETURNING id""", rx, f"mock/rx-{number:05}.png", at)
    items = []
    for pos, (sku, code, cost, med, name, strength, form, unit, price) in enumerate(products, 1):
        qty = 3 + (number+pos) % 6
        label = Jsonb(dict(name=name, strength=strength, form=form, unit=unit, quantity=qty,
                           instructions="Dữ liệu giả lập", sku=code))
        item = one(db, """INSERT INTO prescription_items(image_id,position,medicine_id,extraction,
            approved,created_at) VALUES (%s,%s,%s,%s,%s,%s) RETURNING id""",
            image, pos, med, label, label if state == "APPROVED" else None, at)
        items.append((item, sku, qty, unit, price))
    if state != "REVIEW":
        db.execute("""INSERT INTO prescription_reviews(image_id,reviewer_id,decision,changes,reason,created_at)
            VALUES (%s,%s,%s,'{}',%s,%s)""", (image, pharmacist, state,
            None if state == "APPROVED" else "Ảnh mẫu thiếu thông tin", at+timedelta(minutes=1)))
    if not quote_state:
        return
    quote = one(db, """INSERT INTO quotes(prescription_id,revision,state,created_at)
        VALUES (%s,1,'DRAFT',%s) RETURNING id""", rx, at+timedelta(minutes=2))
    complete = True
    for item, sku, qty, unit, price in items:
        available = one(db, """SELECT coalesce(sum(quantity_on_hand-quantity_reserved),0)
            FROM inventory_batches WHERE sku_id=%s AND status='ACTIVE' AND expiry_date>%s""",
            sku, at.date()) >= qty
        db.execute("""INSERT INTO quote_items(quote_id,item_id,sku_id,available,quantity,unit,unit_price,created_at)
            VALUES (%s,%s,%s,%s,%s,%s,%s,%s)""",
            (quote, item, sku, available, qty, unit, price if available else None, at+timedelta(minutes=2)))
        complete &= available
    if complete:
        db.execute("UPDATE quotes SET state=%s WHERE id=%s", (quote_state, quote))
    return rx, quote


def seed(db, run, profile, seed_value, day):
    old = db.execute("SELECT profile,seed,as_of,run_id FROM warehouses").fetchone()
    if old:
        if old != (profile, seed_value, day, run):
            raise ValueError("Different seed parameters. Use a fresh isolated database.")
        return False
    limit, customers, total, quotes, *counts = PROFILES[profile]
    warehouse = one(db, """INSERT INTO warehouses(code,profile,seed,as_of,run_id)
        VALUES ('MOCK-01',%s,%s,%s,%s) RETURNING id""", profile, seed_value, day, run)
    products = db.execute("""SELECT s.id,s.sku_code,p.cost_price,m.id,m.name,m.strength,
        m.form,s.sale_unit,p.selling_price FROM medicine_skus s JOIN medicines m ON m.id=s.medicine_id
        JOIN medicine_prices p ON p.sku_id=s.id WHERE p.effective_to IS NULL""").fetchall()
    products.sort(key=lambda p: digest([str(seed_value), p[1]]))
    products = products[:limit]
    if limit and len(products) != limit:
        raise ValueError("Not enough SKUs")
    db.execute("UPDATE medicine_skus SET is_sellable=true WHERE id=ANY(%s)", ([p[0] for p in products],))
    stock(db, warehouse, day, products)
    copy(db, "users(email,role)", [(f"{role.lower()}{i}@example.test", role)
        for role, count in (("BUYER", customers), ("PHARMACIST", 3)) for i in range(count)])
    users = db.execute("SELECT id FROM users ORDER BY id").fetchall()
    states = [state for state, count in zip(STATES, counts) for _ in range(count)]
    good = len(products)*65//100
    for i in range(total):
        at = datetime.combine(day, time(8), ZONE) + timedelta(seconds=i*10)
        buyer, pharmacist = users[i % customers][0], users[customers + i%3][0]
        missing = len(states) <= i < quotes and i%3 == 0
        other = (len(products)*80+99)//100 if missing else (2*i+1)%good
        pair = [products[(2*i)%good], products[other]]
        state = "APPROVED" if i < quotes else ("REVIEW","NEEDS_INFO","REJECTED")[i%3]
        qstate = None if i >= quotes else "CANCELLED" if i >= len(states) and i%3 == 1 else "SENT"
        result = prescription(db, i, pair, buyer, pharmacist, at, state, qstate)
        if i < len(states):
            at += timedelta(minutes=3)
            order = confirm(db, *result, buyer, at)
            timeline(db, order, states[i], buyer, pharmacist, at, i)
    return True
