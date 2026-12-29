"""Run via stdin inside the local simulated API and its isolated init service."""
import os
import warnings
from pathlib import Path

from app.core.db import engine

BASE = "/api/v1/medicines"


def api_checks():
    from fastapi.testclient import TestClient
    from sqlalchemy.exc import ProgrammingError
    from app.main import app

    assert engine.url.username == "vnmed24_api"
    with engine.connect() as conn:
        assert conn.exec_driver_sql("SELECT current_user,current_schema()").one() == ("vnmed24_api", "vnmed24")
        for table in ("dav_price_raw", "dav_otc_raw", "medicines", "medicine_prices"):
            try:
                conn.exec_driver_sql(f"SELECT 1 FROM vnmed24.{table} LIMIT 1")
            except ProgrammingError as exc:
                assert exc.orig.sqlstate == "42501"
                conn.rollback()
            else:
                raise AssertionError(f"Unexpected SELECT on {table}")
        assert not conn.exec_driver_sql("""SELECT EXISTS (SELECT 1 FROM information_schema.table_privileges
            WHERE grantee=current_user AND table_schema='vnmed24' AND privilege_type <> 'SELECT')""").scalar()

    grouped = os.environ["DAV_GROUPS"] == "1"
    client = TestClient(app)
    with warnings.catch_warnings():
        warnings.filterwarnings("error", message="Duplicate Operation ID .*medicines.*")
        paths = client.get("/openapi.json").json()["paths"]
    expected = {"", "/stats", "/{medicine_id}"}
    if grouped:
        expected.update({"/groups", "/groups/{registration}"})
    assert {p[len(BASE):] for p in paths if p.startswith(BASE)} == expected
    assert len({paths[BASE+p]["get"]["operationId"] for p in expected}) == len(expected)
    stats = client.get(BASE + "/stats").json()
    assert stats == dict(medicines=19132, skus=20480, **({"groups": 17859} if grouped else {}))
    hit = client.get(BASE, params={"q": "VD-31429-19"}).json()["items"][0]
    assert hit["id"] > 100001
    pack = client.get(f"{BASE}/{hit['id']}").json()["packages"][0]
    assert pack["wholesale"] is None and pack["status"] == "conflict"
    assert client.get(BASE + "/1").status_code == 404
    if grouped:
        seen = set()
        products = skus = 0
        for page in range(1, 180):
            data = client.get(BASE + "/groups", params={"limit": 100, "page": page}).json()
            assert data["total"] == 17859
            for r in data["items"]:
                assert r["registration"] not in seen and r["products"] == r["matched"]
                seen.add(r["registration"])
                products += r["products"]
                skus += r["skus"]
        assert (len(seen), products, skus) == (17859, 19132, 20480)
        print("PASS 179 pages", len(seen), products, skus)
    print("PASS API role, OpenAPI, isolated IDs, disputed price, grouped =", grouped)


def admin_checks():
    from app import import_dav_groups
    from app.dav_sim import rehearse

    folder = Path("/tmp/check")
    # Test within a savepoint. Never commit changes to the original local snapshot.
    with engine.connect() as conn:
        db = conn.connection.driver_connection
        with db.transaction(force_rollback=True):
            assert db.execute("SELECT count(*) FROM vnmed24.dav_price_raw").fetchone()[0] == 40389
            assert db.execute("SELECT count(*) FROM vnmed24.dav_otc_raw").fetchone()[0] == 5248
            import_dav_groups.publish(db, folder)
            with db.transaction(force_rollback=True):
                db.execute("""UPDATE vnmed24.medicines SET registration='INVALID'
                              WHERE id=(SELECT min(id) FROM vnmed24.dav_catalog)""")
                try:
                    import_dav_groups.publish(db, folder)
                except ValueError as error:
                    assert "registration mismatch" in str(error)
                else:
                    raise AssertionError("Wrong registration accepted")
            db.execute("""UPDATE vnmed24.medicine_prices SET wholesale=0.01
                          WHERE sku_code=(SELECT min(sku_code) FROM vnmed24.price_status_v1
                          WHERE status='selected')""")
            try:
                import_dav_groups.publish(db, folder)
            except ValueError as error:
                assert "SKU mismatch" in str(error)
            else:
                raise AssertionError("Price mismatch accepted")
            assert db.execute("SELECT count(*) FROM vnmed24.price_status_v1").fetchone()[0] == 20480
            # Evaluate the actual detail query with a missing status under the API role.
            os.environ["DB_TARGET"] = "dav_sim"
            from app.api.v1.medicines import PACKAGES
            sku = db.execute("""DELETE FROM vnmed24.price_status_v1 WHERE sku_code=(
                SELECT min(sku_code) FROM vnmed24.price_status_v1 WHERE status='selected')
                RETURNING sku_code""").fetchone()[0]
            db.execute("SET LOCAL ROLE vnmed24_api")
            packages = db.execute(f"""SELECT {PACKAGES} FROM vnmed24.dav_catalog m
                JOIN vnmed24.dav_packages hit ON hit.medicine_id=m.id WHERE hit.sku_code=%s""",
                                  (sku,)).fetchone()[0]
            assert next(p for p in packages if p["sku_code"] == sku)["wholesale"] is None
        assert db.execute("SELECT count(*) FROM vnmed24.price_status_v1").fetchone()[0] == 20480
    try:
        rehearse(folder)
    except RuntimeError as error:
        assert "Refusing" in str(error)
    else:
        raise AssertionError("Wrong target accepted")
    print("PASS repeated load, registration and price rollback, missing status, target guard")


if __name__ == "__main__":
    if engine.url.database != "dav_supabase_test" or engine.url.host != "db":
        raise SystemExit("Isolated local database required")
    if os.getenv("DB_TARGET") == "dav_sim":
        api_checks()
    else:
        admin_checks()
