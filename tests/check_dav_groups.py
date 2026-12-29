"""Integration checks. Run via the isolated compose init service (see quickstart)."""
from pathlib import Path
from unittest.mock import patch

from app import import_dav_groups as loader


def snapshot(db):
    return db.execute("""SELECT count(*),sum(products),sum(skus),
        (SELECT count(*) FROM dav.price_status WHERE status='selected'),
        (SELECT count(*) FROM dav.price_status WHERE status='conflict'),
        count(*) FILTER(WHERE price_diff), count(*) FILTER(WHERE maker_diff),
        count(*) FILTER(WHERE otc_signal='review') FROM dav.registration_groups""").fetchone()


def check(db, folder):
    assert db.info.dbname == "dav_groups_test"
    before = snapshot(db)
    assert before == (17859, 19132, 20480, 20479, 1, 260, 501, 4)
    with db.transaction(force_rollback=True):
        loader.publish(db, folder)
        assert snapshot(db) == before
        try:
            loader.publish(db, folder / "missing")
        except FileNotFoundError:
            pass
        else:
            raise AssertionError("Missing input accepted")
        original = loader.records
        for column, value in (("medicine_code", "wrong-code"), ("price", "0")):
            def corrupt(path, name):
                rows = original(path, name)
                if name == "skus_clean.csv":
                    yield {**next(rows), column: value}
                yield from rows

            with patch.object(loader, "records", corrupt):
                try:
                    loader.publish(db, folder)
                except ValueError as exc:
                    assert "SKU mismatch" in str(exc)
                else:
                    raise AssertionError("Invalid SKU accepted")
            assert snapshot(db) == before
    print("PASS: totals, repeat load, missing source, code mismatch, price mismatch, rollback")


if __name__ == "__main__":
    if loader.engine.url.database != "dav_groups_test":
        raise SystemExit("Expected local DAV test database")
    with loader.engine.connect() as connection:
        check(connection.connection.driver_connection, Path("/tmp/verify"))
