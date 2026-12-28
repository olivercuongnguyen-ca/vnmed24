"""A small synthetic snapshot exercises the real migration, COPY and publication."""
import csv

import pytest

from app import import_dav
from app.core.db import engine


def test_dav_resume_and_publish(monkeypatch, tmp_path):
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

    with engine.connect() as conn:
        db = conn.connection.driver_connection
        with db.transaction():
            assert db.execute("SELECT count(*) FROM dav.import_runs").fetchone() == (0,)
            before = db.execute("SELECT * FROM public.medicines ORDER BY id").fetchall()
        with monkeypatch.context() as m:
            m.setattr(import_dav, "write", interrupt)
            with pytest.raises(RuntimeError, match="interrupted"):
                import_dav.ingest(db, tmp_path, 1)
        with db.transaction():
            assert db.execute("SELECT count(*) FROM dav.catalog").fetchone() == (0,)
            assert db.execute("SELECT count(*) FROM dav.packages").fetchone() == (0,)
            assert db.execute("SELECT count(*) FROM dav.products").fetchone() == (1,)
        import_dav.ingest(db, tmp_path, 2)
        import_dav.ingest(db, tmp_path, 2)
        with db.transaction():
            assert db.execute("SELECT code, classification FROM dav.catalog").fetchall() == [
                ("DAV-test", "UNKNOWN")
            ]
            assert db.execute("SELECT sku_code, wholesale, url FROM dav.packages").fetchall() == [
                ("sku", 100, "https://example.org")
            ]
            assert db.execute("SELECT * FROM public.medicines ORDER BY id").fetchall() == before
            assert db.execute("SELECT count(*) FROM dav.import_batches WHERE error IS NULL").fetchone() == (6,)
            db.execute("DELETE FROM dav.import_runs WHERE report->>'medicines' = '1'")


def test_reject_changed_source(tmp_path):
    for filename in import_dav.FILES:
        (tmp_path / filename).write_bytes(b"invalid")
    with pytest.raises(ValueError, match="Checksum mismatch"):
        import_dav.load(tmp_path)
