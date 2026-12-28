import pytest
from fastapi.testclient import TestClient
from sqlalchemy import text

from app.main import app
from app.core.db import engine
from app.seed_demo import seed
from app.services.ai.local_reader import LocalReader
from app.services.matching.rx_match import match_line
from app.api.v1.prescriptions import Line

BASE = "/api/v1/prescriptions"


def login(username):
    client = TestClient(app)
    assert client.post("/api/v1/sessions", json={"username": username}).status_code == 201
    return client


def test_draft_roles_and_version(monkeypatch, tmp_path):
    assert engine.url.database == "vnmed24_test"
    seed()
    monkeypatch.setenv("IMAGE_DIR", str(tmp_path))
    monkeypatch.setenv("PRESCRIPTION_PROVIDER", "local")
    monkeypatch.setattr("app.services.ai.local_reader.call", lambda *a, **kw: [
        {"drug_name": "Demo", "strength": "2 mg", "quantity": None, "unreadable_fields": ["verify"]}
    ])
    assert TestClient(app).get(BASE).status_code == 401
    a, b, pharmacist = map(login, ["buyer_a", "buyer_b", "pharmacist"])
    image = b"\x89PNG\r\n\x1a\n" + b"stub"
    assert a.post(BASE, content=b"bad", headers={"content-type":"image/png"}).status_code == 415
    assert a.post(BASE, content=image, headers={"content-type":"application/pdf"}).status_code == 415
    result = a.post(BASE, content=image, headers={"content-type":"image/png"})
    assert result.status_code == 201, result.text
    draft = result.json()
    url = BASE + "/" + str(draft["id"])
    try:
        assert draft["lines"][0]["package_count"] == ""
        assert a.get(url + "/image").content == image
        assert b.get(url).status_code == b.get(url + "/image").status_code == 404
        assert not any(r["id"] == draft["id"] for r in b.get(BASE).json())
        body = {"version": 1, "lines": draft["lines"]}
        assert a.put(url, json=body).status_code == 403
        assert a.post(url + "/check", json=body).status_code == 403
        body["lines"][0]["drug_name"] = "Edited"
        assert pharmacist.put(url, json=body).json()["version"] == 2
        assert pharmacist.put(url, json=body).status_code == 409
        assert pharmacist.post(url + "/check", json=body).status_code == 409
        assert a.get(url).json()["lines"][0]["drug_name"] == "Edited"
        with engine.connect() as db:
            assert db.scalar(text("SELECT original->0->>'drug_name' FROM rx.drafts WHERE id=:id"),
                             {"id": draft["id"]}) == "Demo"
            assert not db.scalar(text("SELECT count(*) FROM orders"))
    finally:
        with engine.begin() as db:
            db.execute(text("DELETE FROM rx.drafts WHERE id=:id"), {"id": draft["id"]})


def test_local_reader_fails_closed(monkeypatch):
    from fastapi import HTTPException
    def offline(*a, **kw):
        raise OSError()
    monkeypatch.setattr("app.services.ai.local_reader.call", offline)
    with pytest.raises(HTTPException) as exc:
        LocalReader().parse(b"image", "image/png")
    assert exc.value.status_code == 503


def test_dav_no_automatic_substitution():
    row = dict(name="Panactol Plus", strength="500 mg + 30 mg", ingredient="Paracetamol + Codein",
               form="Viên nén", sku="SKU-" + "1"*20, packaging="Hộp", unit="viên")
    assert match_line([row], Line(drug_name="Panactol", strength="500 mg"))["status"] != "MATCHED"
    assert match_line([dict(row, name="NaCl", form="Dung dịch tiêm truyền",
                           strength="0.9%", ingredient="Sodium chloride")],
                      Line(drug_name="NaCl", strength="0.9%", route="Dùng ngoài"))["status"] != "MATCHED"


def test_missing_volume_only_allows_comparison():
    product = dict(name="Dixasyro", strength="2 mg", form="Dung dịch uống",
                   ingredient="Mỗi 5 ml chứa: Dexamethason 2 mg", unit="ống",
                   sku="SKU-" + "1"*20, packaging="Hộp 10 ống")
    line = Line(drug_name="Dixasyro", strength="2 mg", form="Dung dịch uống")
    result = match_line([product], line)
    assert result["status"] == "NOT_FOUND" and not result["choices"]
    assert "thể tích" in result["warning"]
    assert result["suggestions"][0]["sku"] == product["sku"]
    line.sku = product["sku"]
    assert match_line([product], line)["status"] == "NOT_FOUND"
    line.strength = "2 mg/5 ml"
    assert match_line([product], line)["status"] == "MATCHED"
