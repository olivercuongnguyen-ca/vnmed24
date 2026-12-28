from .inventory import one
from .seed import PROFILES, STATES

CHECKS = {
    "wrong sale unit or inactive SKU": """SELECT q.id FROM quote_items q
        LEFT JOIN medicine_skus s ON s.id=q.sku_id
        WHERE s.is_sellable IS NOT TRUE OR q.unit<>s.sale_unit""",
    "incorrect review or revision": """SELECT q.id FROM quotes q
        JOIN quote_items qi ON qi.quote_id=q.id JOIN prescription_items i ON i.id=qi.item_id
        JOIN prescription_images p ON p.id=i.image_id JOIN medicine_skus s ON s.id=qi.sku_id
        WHERE (q.prescription_id,q.revision,s.medicine_id) IS DISTINCT FROM
              (p.prescription_id,p.revision,i.medicine_id) OR i.approved IS NULL
        OR NOT EXISTS (SELECT 1 FROM prescription_reviews r JOIN users u ON u.id=r.reviewer_id
            WHERE r.image_id=p.id AND r.decision='APPROVED' AND u.role='PHARMACIST'
            AND r.created_at<=q.created_at)""",
    "wrong event actor or transition": """SELECT id FROM (
        SELECT e.*,u.role,o.status,p.owner_id,lag(next_status) OVER
          (PARTITION BY order_id ORDER BY e.created_at,e.id) AS prior
        FROM order_events e JOIN orders o ON o.id=e.order_id
        JOIN prescriptions p ON p.id=o.prescription_id JOIN users u ON u.id=e.actor_id
        ) history WHERE previous_status IS DISTINCT FROM prior OR
        CASE WHEN next_status IN ('CONFIRMED','CANCELLED')
          THEN actor_id<>owner_id OR role<>'BUYER' ELSE role<>'PHARMACIST' END""",
    "incorrect reservation balance": """SELECT b.id FROM inventory_batches b
        LEFT JOIN inventory_reservations r ON r.batch_id=b.id AND r.status='RESERVED'
        GROUP BY b.id HAVING coalesce(sum(r.quantity),0)<>b.quantity_reserved""",
    "missing SKU source/price": """SELECT s.id FROM medicine_skus s
        LEFT JOIN medicine_prices p ON s.id=p.sku_id AND p.effective_to IS NULL
        LEFT JOIN medicine_sources d ON d.id=p.source_id
        WHERE d.id IS NULL OR p.selling_price<>ceil(p.reference_price*0.012)*100""",
    "unbalanced batch": """SELECT b.id FROM inventory_batches b
        LEFT JOIN stock_movements m ON m.batch_id=b.id GROUP BY b.id HAVING
        b.quantity_on_hand<>sum(CASE WHEN kind IN ('OPENING','RESTOCK') THEN quantity
            WHEN kind='ISSUE' THEN -quantity ELSE 0 END) OR
        b.quantity_reserved<>sum(CASE WHEN kind='RESERVE' THEN quantity
            WHEN kind IN ('ISSUE','RELEASE') THEN -quantity ELSE 0 END)""",
    "invalid allocation": """SELECT m.id FROM stock_movements m JOIN inventory_batches b ON b.id=m.batch_id
        WHERE m.kind IN ('RESERVE','ISSUE') AND
        (m.created_at::date>=b.expiry_date OR m.created_at::date<b.manufactured_date)""",
    "inconsistent reservation": """SELECT r.id FROM inventory_reservations r
        JOIN order_items i ON i.id=r.order_item_id JOIN orders o ON o.id=i.order_id
        LEFT JOIN stock_movements m ON m.reservation_id=r.id
        WHERE r.status<>CASE WHEN o.status='CANCELLED' THEN 'RELEASED'
          WHEN o.status IN ('DELIVERING','DELIVERED') THEN 'ISSUED' ELSE 'RESERVED' END
          OR m.quantity IS DISTINCT FROM r.quantity""",
    "missing movement": """SELECT r.id FROM inventory_reservations r LEFT JOIN stock_movements m
        ON m.reservation_id=r.id GROUP BY r.id HAVING count(*) FILTER(WHERE kind='RESERVE')<>1
        OR count(*) FILTER(WHERE kind='ISSUE')<>(r.status='ISSUED')::int
        OR count(*) FILTER(WHERE kind='RELEASE')<>(r.status='RELEASED')::int""",
    "partial order": """SELECT i.id FROM order_items i JOIN orders o ON o.id=i.order_id
        JOIN quote_items q ON q.id=i.quote_item_id LEFT JOIN inventory_reservations r ON r.order_item_id=i.id
        GROUP BY i.id,q.id,o.id HAVING sum(r.quantity) IS DISTINCT FROM i.quantity::bigint
        OR (i.sku_id,i.quantity,i.unit_price,i.unit,o.quote_id)
           IS DISTINCT FROM (q.sku_id,q.quantity,q.unit_price,q.unit,q.quote_id)""",
    "invalid quote": """SELECT q.id FROM quotes q JOIN prescriptions p ON p.id=q.prescription_id
        LEFT JOIN orders o ON o.quote_id=q.id LEFT JOIN quote_items qi ON qi.quote_id=q.id
        LEFT JOIN order_items i ON i.quote_item_id=qi.id
        WHERE q.revision<>p.revision OR p.state<>'APPROVED' OR qi.id IS NULL
        OR (q.state='ACCEPTED')<>(o.id IS NOT NULL) OR (q.state='ACCEPTED' AND i.id IS NULL)
        OR (q.state<>'DRAFT' AND NOT qi.available)""",
    "shipment mismatch": """SELECT o.id FROM orders o LEFT JOIN shipments s ON s.order_id=o.id
        WHERE (s.id IS NOT NULL)<>(o.status IN ('PREPARING','DELIVERING','DELIVERED'))
        OR (s.shipped_at IS NOT NULL)<>(o.status IN ('DELIVERING','DELIVERED'))
        OR (s.delivered_at IS NOT NULL)<>(o.status='DELIVERED')""",
    "event history": """SELECT o.id FROM orders o LEFT JOIN order_events e ON e.order_id=o.id
        GROUP BY o.id HAVING array_agg(e.next_status ORDER BY e.created_at) IS DISTINCT FROM
        CASE o.status WHEN 'CANCELLED' THEN ARRAY['CONFIRMED','CANCELLED']
        ELSE (ARRAY['CONFIRMED','PREPARING','DELIVERING','DELIVERED'])[1:
          array_position(ARRAY['CONFIRMED','PREPARING','DELIVERING','DELIVERED'],o.status)] END""",
}


def stats(db):
    tables = ("medicines", "medicine_skus", "inventory_batches", "stock_movements",
              "prescriptions", "quotes", "orders", "shipments")
    data = {t: one(db, f"SELECT count(*) FROM {t}") for t in tables}
    for name, table, field in (("accounts","users","role"), ("types","medicines","prescription_type"),
                               ("order_states","orders","status"), ("quote_states","quotes","state")):
        data[name] = dict(db.execute(f"SELECT {field},count(*) FROM {table} GROUP BY 1").fetchall())
    data["inventory"] = dict(db.execute("""SELECT CASE WHEN expired_only THEN 'expired'
        WHEN near_expiry THEN 'near_expiry' WHEN available=0 THEN 'empty' WHEN available<=10 THEN 'low'
        ELSE 'normal' END, count(*) FROM mock_stock GROUP BY 1""").fetchall())
    data["restocks"] = one(db, "SELECT count(*) FROM stock_movements WHERE kind='RESTOCK'")
    return data


def verify(db):
    row = db.execute("""SELECT profile,as_of,seed,report FROM warehouses w
        JOIN import_runs r ON w.run_id=r.id""").fetchone()
    if not row:
        raise ValueError("No seed found")
    profile, day, seed, report = row
    limit, buyers, rx, quotes, *statuses = PROFILES[profile]
    n = limit or report["skus"]
    data = stats(db)
    expected = dict(medicines=report["medicines"], medicine_skus=report["skus"],
                    prescriptions=rx, quotes=quotes, orders=sum(statuses), shipments=sum(statuses[1:4]),
                    accounts={"BUYER":buyers, "PHARMACIST":3}, order_states=dict(zip(STATES,statuses)),
                    inventory_batches=n*2+n//2+data["restocks"])
    if profile == "demo" and not data["restocks"]:
        expected["inventory"] = dict(normal=650, low=150, empty=100, near_expiry=50, expired=50)
    failures = [key for key, value in expected.items() if data[key] != value]
    if sum(data["inventory"].values()) != n or one(db, "SELECT count(*) FROM medicine_skus WHERE is_sellable") != n:
        failures.append("sellable")
    for label, sql in CHECKS.items():
        if one(db, f"SELECT EXISTS({sql})"):
            failures.append(label)
    if failures:
        raise ValueError(f"Verification failed: {failures}, observed: {data}")
    return dict(verified=True, profile=profile, as_of=day, seed=seed, **data)
