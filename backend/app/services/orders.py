"""State transitions run under the order lock in the caller's transaction."""

import json
import re
from fastapi import HTTPException
from sqlalchemy import text
from app.services.pricing_service import validate_partner_price_cap


def require(
    condition, msg="Trạng thái hoặc phiên bản đã thay đổi. Hãy tải lại.", code=409
):
    if not condition:
        raise HTTPException(code, msg)


def one(db, sql, **params):
    row = db.execute(text(sql), params).mappings().first()
    require(row is not None, "Không tìm thấy dữ liệu.", 404)
    return dict(row)


def rows(db, sql, **params):
    return [dict(r) for r in db.execute(text(sql), params).mappings()]


def order(db, oid, user, lock=False):
    sql = "SELECT * FROM orders WHERE id=:oid"
    if user.role == "BUYER":
        sql += " AND buyer_id=:uid"
    return one(db, sql + (" FOR UPDATE" if lock else ""), oid=oid, uid=user.id)


def summary(o):
    keys = (
        "id",
        "buyer_id",
        "status",
        "revision",
        "total_amount",
        "created_at",
        "updated_at",
        "reject_reason",
        "draft_id",
        "draft_version",
        "confirmed_revision",
    )
    return {k: o[k] for k in keys}


def listing(db, user):
    clause = " WHERE buyer_id=:uid" if user.role == "BUYER" else ""
    return [
        summary(o)
        for o in rows(
            db, "SELECT * FROM orders" + clause + " ORDER BY id DESC", uid=user.id
        )
    ]


def items(db, oid):
    return rows(
        db, "SELECT * FROM order_items WHERE order_id=:oid ORDER BY id", oid=oid
    )


def detail(db, oid, user):
    o = order(db, oid, user)
    result = summary(o)
    data = items(db, oid)
    if user.role == "BUYER":
        for item in data:
            for k in ("partner_cost_price", "partner_id", "extracted_json"):
                item.pop(k)
            if not o["reviewed_by"]:
                item.update(
                    unit_price=None, line_total=None, pricing_status="PENDING_PRICE"
                )
    result["items"] = data
    result["events"] = rows(
        db,
        """SELECT to_status, revision, created_at FROM order_events
                                   WHERE order_id=:oid ORDER BY id""",
        oid=oid,
    )
    result["returns"] = rows(
        db,
        """SELECT id,status,reason FROM return_requests
                                    WHERE order_id=:oid""",
        oid=oid,
    )
    return result


def transition(db, o, user, status, note=None, quote=None):
    new = one(
        db,
        """UPDATE orders SET status=:s, revision=revision+1,updated_at=now()
                     WHERE id=:oid RETURNING *""",
        s=status,
        oid=o["id"],
    )
    db.execute(
        text("""INSERT INTO order_events
        (order_id,from_status,to_status,actor_id,note,revision,quote)
        VALUES(:oid,:old,:s,:actor,:note,:rev,CAST(:quote AS jsonb))"""),
        dict(
            oid=o["id"],
            old=o["status"],
            s=status,
            actor=user.id,
            note=note,
            rev=new["revision"],
            quote=json.dumps(quote) if quote else None,
        ),
    )
    return new


def create(db, user, *, draft_id=None, version=None, document=None):
    if draft_id is not None:
        draft = one(
            db,
            "SELECT * FROM rx.drafts WHERE id=:i AND buyer_id=:u FOR UPDATE",
            i=draft_id,
            u=user.id,
        )
        require(draft["version"] == version)
        if draft["submitted"]:
            prev = one(db, "SELECT id FROM orders WHERE draft_id=:i", i=draft_id)
            return detail(db, prev["id"], user)
        db.execute(
            text("UPDATE rx.drafts SET submitted=true WHERE id=:i"), dict(i=draft_id)
        )
        key, mime, lines = draft["object_key"], draft["mime"], draft["lines"]
    else:
        key, mime, lines = document
    require(0 < len(lines) <= 100, "Cần từ 1 đến 100 dòng để duyệt.", 422)
    o = one(
        db,
        """INSERT INTO orders(buyer_id,file_object_key,file_mime_type,draft_id,draft_version,status)
                   VALUES(:u,:k,:m,:d,:v,'AI_PROCESSING') RETURNING *""",
        u=user.id,
        k=key,
        m=mime,
        d=draft_id,
        v=version,
    )
    for line in lines:
        qty = line.get("quantity")
        if draft_id:
            match = re.fullmatch(
                r"\s*([1-9]\d{0,7})\s*[^\d]*", line.get("package_count", "")
            )
            qty = int(match[1]) if match else None
        name = line.get("drug_name") or ""
        dose = line.get("dosage") or line.get("strength")
        require(
            len(name) <= 255
            and len(dose or "") <= 255
            and (qty is None or 0 < qty <= 2147483647),
            "Dòng thuốc vượt giới hạn.",
            422,
        )
        db.execute(
            text("""INSERT INTO order_items(order_id,extracted_json,drug_name,dosage,quantity,pricing_status)
                           VALUES(:oid,CAST(:raw AS jsonb),:name,:dose,:qty,'PENDING_PRICE')"""),
            dict(oid=o["id"], raw=json.dumps(line), name=name, dose=dose, qty=qty),
        )
    transition(db, o, user, "PENDING_PHARMACIST")
    return detail(db, o["id"], user)


def review(db, oid, user, body):
    o = order(db, oid, user, True)
    require(
        o["status"] in ("PENDING_PHARMACIST", "PENDING_RECONFIRM")
        and o["revision"] == body.expected_revision
    )
    old = {i["id"]: i for i in items(db, oid)}
    ids = {p.item_id for p in body.items}
    require(
        len(ids) == len(body.items) and ids <= old.keys(),
        "Dòng không thuộc đơn hoặc bị lặp.",
        422,
    )
    for patch in body.items:
        row = old[patch.item_id]
        row.update(patch.model_dump(exclude_unset=True, exclude={"item_id"}))
        require(
            row["quantity"] and row["quantity"] <= 2147483647,
            "Cần tên và số lượng hợp lệ.",
            422,
        )
        if row["supply_source"] == "INTERNAL":
            med = one(
                db,
                "SELECT * FROM medicines WHERE id=:i AND is_active",
                i=row["medicine_id"],
            )
            row.update(
                unit_price=med["listed_price"],
                partner_id=None,
                partner_cost_price=None,
                drug_name=med["brand_name"],
            )
        else:
            require(
                row["drug_name"]
                and row["drug_name"].strip()
                and row["supply_source"] == "PARTNER"
                and row["partner_id"]
                and patch.partner_cost_price
                and patch.unit_price,
                "Cần nguồn, giá vốn và giá bán đối tác.",
                422,
            )
            one(
                db,
                "SELECT id FROM partners WHERE id=:i AND is_active",
                i=row["partner_id"],
            )
            row["medicine_id"] = None
            validate_partner_price_cap(row["unit_price"], row["partner_cost_price"])
        amount = row["quantity"] * row["unit_price"]
        require(
            0 < amount <= 2147483647 and (row["partner_cost_price"] or 0) <= 2147483647,
            "Giá không hợp lệ.",
            422,
        )
        db.execute(
            text("""UPDATE order_items SET medicine_id=:medicine_id,drug_name=:drug_name,dosage=:dosage,
          quantity=:quantity,supply_source=:supply_source,partner_id=:partner_id,pricing_status='PRICED',
          partner_cost_price=:partner_cost_price,unit_price=:unit_price,line_total=:amount WHERE id=:id"""),
            {**row, "amount": amount},
        )
    data = items(db, oid)
    total = None
    if body.publish:
        require(
            data
            and all(i["pricing_status"] == "PRICED" and i["line_total"] for i in data),
            "Chưa đủ giá và số lượng.",
            422,
        )
        total = sum(i["line_total"] for i in data)
        require(total <= 2147483647, "Tổng tiền vượt giới hạn.", 422)
    db.execute(
        text("""UPDATE orders SET confirmed_revision=NULL, total_amount=:total,
                       reviewed_by=:reviewer WHERE id=:oid"""),
        dict(total=total, reviewer=user.id if body.publish else None, oid=oid),
    )
    transition(
        db,
        o,
        user,
        "PENDING_RECONFIRM" if body.publish else "PENDING_PHARMACIST",
        body.note,
        data if body.publish else None,
    )
    return detail(db, oid, user)


def confirm(db, oid, user, body):
    o = order(db, oid, user, True)
    key = body.idempotency_key or f"{oid}-{body.expected_revision}"
    inserted = db.scalar(
        text("""INSERT INTO rx.confirmations(buyer_id,request_key,order_id,revision)
        VALUES(:uid,:key,:oid,:rev) ON CONFLICT DO NOTHING RETURNING order_id"""),
        dict(uid=user.id, key=key, oid=oid, rev=body.expected_revision),
    )
    if not inserted:
        prev = one(
            db,
            "SELECT * FROM rx.confirmations WHERE buyer_id=:u AND request_key=:k",
            u=user.id,
            k=key,
        )
        require(
            prev["order_id"] == oid
            and prev["revision"] == body.expected_revision
            and o["confirmed_revision"] == body.expected_revision
        )
        return detail(db, oid, user)
    require(
        o["status"] == "PENDING_RECONFIRM"
        and o["revision"] == body.expected_revision
        and o["reviewed_by"]
        and o["total_amount"]
    )
    db.execute(
        text("UPDATE orders SET confirmed_revision=revision WHERE id=:i"), dict(i=oid)
    )
    transition(db, o, user, "PENDING_PHARMACIST")
    return detail(db, oid, user)


def inventory(db, oid, user, reason):
    if reason == "DISPATCH":
        sql = """SELECT medicine_id, -sum(quantity) AS delta FROM order_items
               WHERE order_id=:oid AND supply_source='INTERNAL' GROUP BY medicine_id ORDER BY medicine_id"""
    else:
        sql = """SELECT medicine_id, -delta_qty AS delta FROM inventory_transactions
               WHERE order_id=:oid AND reason='DISPATCH' ORDER BY medicine_id"""
    for line in rows(db, sql, oid=oid):
        args = dict(
            i=line["medicine_id"], n=line["delta"], oid=oid, u=user.id, r=reason
        )
        changed = db.scalar(
            text("""UPDATE medicines SET stock_quantity=stock_quantity+:n,updated_at=now()
            WHERE id=:i AND (:n>0 OR is_active) AND stock_quantity>= -:n RETURNING id"""),
            args,
        )
        require(changed, "Không đủ tồn kho hoặc thuốc đã ngừng bán.")
        db.execute(
            text("""INSERT INTO inventory_transactions(medicine_id,order_id,delta_qty,reason,actor_id)
                           VALUES(:i,:oid,:n,:r,:u)"""),
            args,
        )


def decide(db, rid, user, body):
    oid = one(db, "SELECT order_id FROM return_requests WHERE id=:i", i=rid)["order_id"]
    o = order(db, oid, user, True)
    require(o["status"] == "RETURN_REQUESTED")
    ret = one(
        db,
        """UPDATE return_requests SET reviewer_id=:u, reviewed_at=now(),status=:s
                  WHERE id=:i AND status='PENDING' RETURNING *""",
        u=user.id,
        s=body.decision,
        i=rid,
    )
    approved = body.decision == "APPROVED"
    if approved:
        inventory(db, oid, user, "RETURN_APPROVED")
    transition(db, o, user, "RETURNED" if approved else "RETURN_REJECTED", body.note)
    return ret
