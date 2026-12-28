"""Integration matrix, only against the isolated Compose database."""

from concurrent.futures import ThreadPoolExecutor
from io import BytesIO

import pytest
from fastapi.testclient import TestClient
from PIL import Image
from sqlalchemy import text

from app.core.db import engine
from app.main import app
from app.seed_demo import seed

URL = "/api/v1"


def login(name):
    c = TestClient(app, base_url="http://testserver/api/v1/")
    assert c.post("sessions", json={"username": name}).status_code == 201
    return c


@pytest.fixture
def users(tmp_path, monkeypatch):
    assert engine.url.database == "vnmed24_test"
    seed()
    monkeypatch.setenv("IMAGE_DIR", str(tmp_path))
    with engine.begin() as db:
        assert db.scalar(text("select current_database()")) == "vnmed24_test"
        assert not db.scalar(text("select count(*) from orders"))
        before_drafts = db.scalar(text("SELECT coalesce(max(id),0) FROM rx.drafts"))
        stock = db.execute(text("select id,stock_quantity from medicines")).all()
    try:
        yield tuple(login(x) for x in ("buyer_a", "buyer_b", "pharmacist", "shipper"))
    finally:
        with engine.begin() as db:
            for table in (
                "inventory_transactions",
                "order_events",
                "return_requests",
                "order_items",
                "orders",
            ):
                db.execute(text("delete from " + table))
            db.execute(
                text("DELETE FROM rx.drafts WHERE id>:before"),
                dict(before=before_drafts),
            )
            for mid, qty in stock:
                db.execute(
                    text("update medicines set stock_quantity=:q where id=:i"),
                    dict(i=mid, q=qty),
                )


def upload(c):
    image = BytesIO()
    Image.new("RGB", (50, 50), "white").save(image, "PNG")
    r = c.post(
        "orders/from-prescription",
        files={"file": ("test.png", image.getvalue(), "image/png")},
    )
    assert r.status_code == 201, r.text
    return "orders/" + str(r.json()["id"])


def good(r):
    assert r.is_success, r.text
    return r.json()


def quote(a, p, path, qty=1):
    current = good(p.get("pharmacist/" + path))
    meds = good(p.get("pharmacist/catalog"))["medicines"]
    rows = [
        dict(
            item_id=i["id"],
            medicine_id=meds[0]["id"],
            quantity=qty,
            supply_source="INTERNAL",
        )
        for i in current["items"]
    ]
    body = dict(items=rows, expected_revision=current["revision"], publish=True)
    url = "pharmacist/" + path + "/items"
    result = good(p.patch(url, json=body))
    assert result["total_amount"] == meds[0]["listed_price"] * qty * len(rows)
    assert p.patch(url, json=body).status_code == 409
    req = dict(
        expected_revision=result["revision"],
        idempotency_key=path + "-" + str(result["revision"]),
    )
    confirmed = good(a.post(path + "/confirm", json=req))
    assert (
        good(a.post(path + "/confirm", json=req))["revision"] == confirmed["revision"]
    )
    return confirmed["revision"]


def dispatch(p, path, rev):
    return p.post("pharmacist/" + path + "/dispatch", json={"expected_revision": rev})


def inventory(path):
    with engine.connect() as db:
        return db.scalar(
            text(
                "select coalesce(sum(delta_qty),0) from inventory_transactions where order_id=:id"
            ),
            dict(id=int(path.split("/")[-1])),
        )


def test_matrix(users):
    a, b, p, s = users
    path = upload(a)
    ph = "pharmacist/" + path
    assert good(a.get("orders")) and not good(b.get("orders"))
    assert b.get(path).status_code == 404
    assert good(p.get("pharmacist/orders"))
    assert p.get(ph + "/document").content.startswith(b"\x89PNG")
    assert "file_object_key" not in a.get(path).text
    assert "partner_cost_price" not in a.get(path).text
    assert a.post(path + "/returns", json={"reason": "early"}).status_code == 409
    assert dispatch(p, path, 1).status_code == 409
    assert (
        p.post(path + "/delivery-status", json={"status": "SHIPPING"}).status_code
        == 403
    )
    for meth, url in [
        ("post", "orders/from-prescription"),
        ("get", "orders"),
        ("get", path),
        ("post", path + "/confirm"),
        ("post", path + "/cancel"),
        ("post", path + "/returns"),
        ("get", "pharmacist/orders"),
        ("get", ph),
        ("get", ph + "/document"),
        ("patch", ph + "/items"),
        ("post", ph + "/dispatch"),
        ("post", ph + "/reject"),
        ("post", "pharmacist/returns/1/decision"),
    ]:
        assert s.request(meth, url).status_code == 403, (meth, url)
    rev = quote(a, p, path)
    rev2 = quote(a, p, path, 2)
    assert dispatch(p, path, rev).status_code == 409
    good(dispatch(p, path, rev2))
    assert inventory(path) == -4
    assert (
        s.post(path + "/delivery-status", json={"status": "DELIVERED"}).status_code
        == 409
    )
    for status in ("SHIPPING", "DELIVERED"):
        r = good(s.post(path + "/delivery-status", json={"status": status}))
        assert "items" not in r and "buyer_id" not in r
        assert a.post(path + "/cancel", json={}).status_code == 409
    ret = good(a.post(path + "/returns", json={"reason": "test"}))
    url = f"pharmacist/returns/{ret['id']}/decision"
    assert a.post(path + "/returns", json={"reason": "again"}).status_code == 409
    good(p.post(url, json={"decision": "APPROVED"}))
    assert p.post(url, json={"decision": "APPROVED"}).status_code == 409
    assert inventory(path) == 0


def test_cancel_and_reject(users):
    a, b, p, s = users
    path = upload(a)
    assert b.post(path + "/cancel", json={}).status_code == 404
    good(dispatch(p, path, quote(a, p, path)))
    with ThreadPoolExecutor(2) as pool:
        codes = list(
            pool.map(lambda _: a.post(path + "/cancel", json={}).status_code, range(2))
        )
    assert sorted(codes) == [200, 409] and inventory(path) == 0
    path = upload(a)
    assert (
        good(p.post("pharmacist/" + path + "/reject", json={"reason": "unreadable"}))[
            "status"
        ]
        == "REJECTED"
    )
    assert (
        a.post(
            "orders/from-prescription", files={"file": ("x", b"xx", "image/png")}
        ).status_code
        == 415
    )


def test_last_stock(users):
    a, b, p, s = users
    paths = [upload(a), upload(b)]
    revs = [quote(c, p, path) for c, path in zip([a, b], paths)]
    mid = good(p.get("pharmacist/catalog"))["medicines"][0]["id"]
    with engine.begin() as db:
        db.execute(
            text("update medicines set stock_quantity=2 where id=:i"), dict(i=mid)
        )
    with ThreadPoolExecutor(2) as pool:
        codes = list(
            pool.map(lambda i: dispatch(p, paths[i], revs[i]).status_code, range(2))
        )
    assert sorted(codes) == [200, 409]
    assert sum(map(inventory, paths)) == -2


def test_submit_existing_draft_and_partner_cap(users, monkeypatch):
    from app.api.v1 import prescriptions
    from app.services.ai.mocks import MockPrescriptionDocumentReader

    monkeypatch.setenv("PRESCRIPTION_PROVIDER", "local")
    monkeypatch.setattr(
        prescriptions, "get_prescription_reader", MockPrescriptionDocumentReader
    )
    a, b, p, s = users
    f = BytesIO()
    Image.new("RGB", (40, 40)).save(f, "PNG")
    draft = good(
        a.post(
            "prescriptions", content=f.getvalue(), headers={"Content-Type": "image/png"}
        )
    )
    submit = {"draft_id": draft["id"], "version": draft["version"]}
    url = "orders/from-prescription"
    assert b.post(url, data=submit).status_code == 404
    assert a.post(url, data={**submit, "version": 999}).status_code == 409
    with ThreadPoolExecutor(2) as pool:
        results = list(pool.map(lambda _: good(a.post(url, data=submit)), range(2)))
    assert results[0]["id"] == results[1]["id"]
    path = f"orders/{results[0]['id']}"
    assert (
        p.put(
            "prescriptions/" + str(draft["id"]),
            json={"version": draft["version"], "lines": draft["lines"]},
        ).status_code
        == 409
    )
    partner = good(p.get("pharmacist/catalog"))["partners"][0]
    lines = [
        dict(
            item_id=i["id"],
            supply_source="PARTNER",
            partner_id=partner["id"],
            quantity=1,
            partner_cost_price=100,
            unit_price=131,
        )
        for i in results[0]["items"]
    ]
    body = dict(expected_revision=results[0]["revision"], items=lines, publish=True)
    patch = "pharmacist/" + path + "/items"
    assert p.patch(patch, json=body).status_code == 422
    for line in lines:
        line["unit_price"] = 130
    q = good(p.patch(patch, json=body))
    rev = good(a.post(path + "/confirm", json={"expected_revision": q["revision"]}))[
        "revision"
    ]
    good(dispatch(p, path, rev))
    assert inventory(path) == 0
    for status in ("SHIPPING", "DELIVERED"):
        good(s.post(path + "/delivery-status", json={"status": status}))
    ret = good(a.post(path + "/returns", json={"reason": "test"}))
    good(
        p.post(
            f"pharmacist/returns/{ret['id']}/decision", json={"decision": "REJECTED"}
        )
    )
    assert good(a.get(path))["status"] == "RETURN_REJECTED" and inventory(path) == 0


def test_webp_and_multipage_pdf(users):
    a, *_ = users
    for fmt, mime, pages in [("WEBP", "image/webp", 1), ("PDF", "application/pdf", 2)]:
        image = Image.new("RGB", (45, 45), "white")
        f = BytesIO()
        image.save(
            f,
            fmt,
            **({"save_all": True, "append_images": [image]} if pages > 1 else {}),
        )
        o = good(
            a.post(
                "orders/from-prescription",
                files={"file": ("sample", f.getvalue(), mime)},
            )
        )
        assert len(o["items"]) == pages * 2


def test_race_shipping_cancel(users):
    a, _, p, s = users
    path = upload(a)
    good(dispatch(p, path, quote(a, p, path)))
    with ThreadPoolExecutor(2) as pool:
        x = pool.submit(a.post, path + "/cancel", json={})
        y = pool.submit(s.post, path + "/delivery-status", json={"status": "SHIPPING"})
    assert sorted([x.result().status_code, y.result().status_code]) == [200, 409]
    status = good(a.get(path))["status"]
    assert (status, inventory(path)) in {("SHIPPING", -2), ("CANCELLED", 0)}
