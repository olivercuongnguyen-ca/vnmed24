"""A small synthetic snapshot exercises the real migration, COPY and API."""
import csv

import pytest
from fastapi.testclient import TestClient

from app import import_dav
from app.core.db import engine
from app.main import app


def test_dav_resume_and_api(monkeypatch, tmp_path):
    assert engine.url.database == "vnmed24_test"
    for filename in import_dav.FILES:
        with (tmp_path / filename).open("w", newline="", encoding="utf8") as f:
            csv.writer(f).writerows([["id"], ["1"], ["2"]])
    monkeypatch.setattr(import_dav, "EXPECTED", (2, 2, 1, 1))
    report = dict(price_rows=2, otc_rows=2, medicines=1, skus=1)
    meds = [("DAV-test", "Đỏ", "", "50mg", "Viên", "viên", "ABC", "Test",
             "Lab", "Việt Nam", "UNKNOWN", "DAV")]
    packs = [("sku", "DAV-test", "Hộp", "viên", 1, "https://example.org",
              "2026-01-01", "2026-01-01", None, 100)]
    monkeypatch.setattr(import_dav, "load", lambda _: (report, meds, packs))
    write = import_dav.write

    def interrupt(db, stage, rows):
        write(db, stage, rows)
        if stage == "packages":
            raise RuntimeError("interrupted")

    client = TestClient(app)
    base = "/api/v1/medicines"
    with engine.connect() as conn:
        db = conn.connection.driver_connection
        with db.transaction():
            assert db.execute("SELECT count(*) FROM dav.import_runs").fetchone() == (0,)
        with monkeypatch.context() as m:
            m.setattr(import_dav, "write", interrupt)
            with pytest.raises(RuntimeError, match="interrupted"):
                import_dav.ingest(db, tmp_path, 1)
        assert client.get(base).json()["total"] == 0
        import_dav.ingest(db, tmp_path, 2)
        import_dav.ingest(db, tmp_path, 2)
        assert client.get(base + "/stats").json() == {"medicines": 1, "skus": 1}
        result = client.get(base, params={"q":"do", "country":"viet nam", "form":"vien"}).json()
        assert result["total"] == 1
        item = client.get(base + "/" + str(result["items"][0]["id"])).json()
        assert item["packages"][0]["wholesale"] == 100
        assert client.get(base + "?classification=OTC").json()["total"] == 0
        assert client.get(base + "?limit=101").status_code == 422
        assert client.get(base + "/0").status_code == 404
        with db.transaction():
            run = db.execute("SELECT run_id FROM dav.products WHERE code='DAV-test'").fetchone()[0]
            db.execute("DELETE FROM dav.import_batches WHERE run_id=%s", (run,))
            for table in ("dav.dav_price_raw", "dav.dav_otc_raw"):
                db.execute(f"DELETE FROM {table} WHERE run_id=%s", (run,))
            db.execute("DELETE FROM dav.pack_records WHERE sku_code='sku'")
            db.execute("DELETE FROM dav.products WHERE code='DAV-test'")
            db.execute("DELETE FROM dav.import_runs WHERE id=%s", (run,))
