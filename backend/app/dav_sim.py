"""Rehearse DAV publication on a dedicated local PostgreSQL, never a remote target."""
import os
import sys
from importlib import import_module
from pathlib import Path

from alembic.migration import MigrationContext
from alembic.operations import Operations
from psycopg import sql
from psycopg.types.json import Jsonb

from app import dav, import_dav, import_dav_groups
from app.core.db import engine


def copy(db, target, rows):
    with db.cursor().copy(f"COPY {target} FROM STDIN") as stream:
        for row in rows:
            stream.write_row(row)


def seed(connection, db):
    # Reuse the original DAV migration on a minimal model of the pre-DAV table.
    db.execute("""CREATE SCHEMA vnmed24;
        SET LOCAL search_path TO vnmed24;
        CREATE TABLE medicines (
            id bigint GENERATED ALWAYS AS IDENTITY (START WITH 100001) PRIMARY KEY,
            code text UNIQUE NOT NULL, name text NOT NULL, strength text, form text);
        INSERT INTO medicines(code,name) VALUES ('SIM-ONLY','Outside the DAV catalog')""")
    migration = import_module("migrations.versions.0004_dav_catalog")
    with Operations.context(MigrationContext.configure(connection)):
        migration.upgrade()
    folder = Path("/dav")
    report, meds, skus = dav.load(folder)
    run = db.execute("INSERT INTO import_runs(fingerprint,report) VALUES (%s,%s) RETURNING id",
                     (dav.digest([dav.VERSION, *dav.FILES.values()]), Jsonb(report))).fetchone()[0]
    for name, table in zip(dav.FILES, ("dav_price_raw", "dav_otc_raw"), strict=True):
        copy(db, table, import_dav.raw(folder / name, run))
    copy(db, """medicines(code,name,strength,form,registration,ingredient,manufacturer,
            country,classification,run_id,search_key,ingredient_key,form_key,country_key)""",
         import_dav.products(meds, run))
    ids = dict(db.execute("SELECT code,id FROM medicines WHERE run_id=%s", (run,)))
    copy(db, "medicine_skus", ((s[0], ids[s[1]], s[2], s[3]) for s in skus))
    copy(db, "medicine_prices", ((s[0], s[9], s[7]) for s in skus))
    copy(db, "medicine_sources", ((s[0], *s[4:7], s[8]) for s in skus))
    db.execute("UPDATE import_runs SET published_at=now() WHERE id=%s", (run,))


def rehearse(folder):
    if (os.getenv("DB_TARGET", "local") != "local" or engine.url.host != "db"
            or engine.url.database != "dav_supabase_test"):
        raise RuntimeError("Refusing to initialize outside the local DAV simulator")
    with engine.begin() as connection:
        db = connection.connection.driver_connection
        if db.info.dbname != "dav_supabase_test":
            raise RuntimeError("Incorrect database")
        if not db.execute("SELECT 1 FROM pg_roles WHERE rolname='vnmed24_api'").fetchone():
            db.execute("CREATE ROLE vnmed24_api LOGIN")
        db.execute(sql.SQL("ALTER ROLE vnmed24_api PASSWORD {}").format(
            sql.Literal(os.environ["DAV_SIM_PASSWORD"])))
        if not db.execute("SELECT to_regnamespace('vnmed24')").fetchone()[0]:
            seed(connection, db)
        fingerprint = db.execute("""SELECT md5(string_agg(p.sku_code||'|'||m.code||'|'||
            m.registration||'|'||trim_scale(p.wholesale)::text,',' ORDER BY p.sku_code COLLATE "C"))
            FROM vnmed24.dav_packages p JOIN vnmed24.dav_catalog m ON m.id=p.medicine_id""").fetchone()[0]
        if fingerprint != "4cf3878c81519917ac7dbaae6f3cb45e":
            raise ValueError("Original DAV catalog differs from the verified snapshot")
        import_dav_groups.publish(db, folder)
        db.execute("""GRANT USAGE ON SCHEMA vnmed24 TO vnmed24_api;
            GRANT SELECT ON vnmed24.dav_catalog,vnmed24.dav_packages,
                vnmed24.registration_groups_v1,vnmed24.price_status_v1 TO vnmed24_api""")
    print("Local DAV rehearsal complete")


if __name__ == "__main__":
    rehearse(Path(sys.argv[1]))
