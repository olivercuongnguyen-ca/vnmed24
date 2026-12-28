"""Import the pinned DAV snapshot in atomic, resumable batches."""
import argparse
import csv
import os
from itertools import islice
from pathlib import Path

from psycopg.types.json import Jsonb

from app.core.db import engine
from app.dav import FILES, VERSION, digest, load, fold

EXPECTED = (40389, 5248, 19132, 20480)


def raw(path, run):
    with path.open(encoding="utf-8-sig", newline="") as f:
        reader = csv.reader(f)
        header = next(reader)
        for i, row in enumerate(reader, 1):
            if len(row) != len(header):
                raise ValueError(f"Invalid row {i}")
            yield run, i, Jsonb(row)


def products(meds, run):
    for code, name, _, strength, form, unit, reg, ingredient, maker, country, kind, _ in meds:
        yield (code, name, strength, form, unit, reg, ingredient, maker, country, kind, run,
               fold(" ".join([name, strength, reg, ingredient, maker, code])),
               fold(ingredient), fold(form), fold(country))


def write(db, stage, rows):
    target = stage
    if stage == "medicines":
        target += """(code,name,strength,form,unit,registration,ingredient,manufacturer,
                     country,classification,run_id,search_key,ingredient_key,form_key,country_key)"""
    if stage == "packages":
        db.execute("""CREATE TEMP TABLE dav_load (
            sku text, med text, pack text, unit text, external_id bigint, url text,
            crawled timestamptz, declared timestamptz, otc_id text, price numeric
        ) ON COMMIT DROP""")
        target = "dav_load"
    with db.cursor().copy(f"COPY {target} FROM STDIN") as stream:
        for row in rows:
            stream.write_row(row)
    if stage == "packages":
        db.execute("""INSERT INTO medicine_skus
            SELECT sku,m.id,pack,d.unit FROM dav_load d JOIN medicines m ON m.code=d.med""")
        db.execute("INSERT INTO medicine_prices SELECT sku,price,declared FROM dav_load")
        db.execute("INSERT INTO medicine_sources SELECT sku,external_id,url,crawled,otc_id FROM dav_load")


def verify(db, run):
    counts = db.execute("""SELECT
        (SELECT count(*) FROM dav_price_raw WHERE run_id=%s),
        (SELECT count(*) FROM dav_otc_raw WHERE run_id=%s),
        (SELECT count(*) FROM medicines WHERE run_id=%s),
        (SELECT count(*) FROM medicines m JOIN medicine_skus s ON s.medicine_id=m.id
          JOIN medicine_prices USING(sku_code) JOIN medicine_sources USING(sku_code)
          WHERE m.run_id=%s),
        (SELECT count(DISTINCT medicine_id) FROM medicine_skus JOIN medicines ON id=medicine_id
          WHERE run_id=%s), pg_database_size(current_database())""", (run,)*5).fetchone()
    if counts[:5] != (*EXPECTED, EXPECTED[2]):
        raise ValueError(f"Counts differ: {counts}")
    print("verified", counts, flush=True)


def ingest(db, folder, size):
    with db.transaction():
        db.execute("SELECT pg_advisory_lock(50405005)")
    try:
        import_snapshot(db, folder, size)
    finally:
        if not db.closed:
            with db.transaction():
                db.execute("SELECT pg_advisory_unlock(50405005)")


def import_snapshot(db, folder, size):
    report, meds, skus = load(folder)
    if tuple(report[k] for k in ("price_rows", "otc_rows", "medicines", "skus")) != EXPECTED:
        raise ValueError(report)
    paths = [folder / name for name in FILES]
    report["headers"] = {}
    for path in paths:
        with path.open(encoding="utf-8-sig", newline="") as f:
            report["headers"][path.name] = next(csv.reader(f))
    fingerprint = digest([VERSION, *FILES.values()])
    with db.transaction():
        schema, used = db.execute("SELECT current_schema(),pg_database_size(current_database())").fetchone()
        print(schema, "bytes before import", used, flush=True)
        if os.getenv("DB_TARGET") == "supabase" and schema != "vnmed24":
            raise RuntimeError("Wrong schema")
        previous = db.execute("SELECT id,fingerprint,report,published_at FROM import_runs").fetchone()
        if previous:
            run, old, saved, published = previous
            if old != fingerprint or saved["headers"] != report["headers"]:
                raise ValueError("Unexpected snapshot")
            if published:
                return verify(db, run)
            size = saved["batch_size"]
        else:
            report["batch_size"] = size
            run = db.execute("INSERT INTO import_runs(fingerprint,report) VALUES (%s,%s) RETURNING id",
                             (fingerprint, Jsonb(report))).fetchone()[0]
        done = set(db.execute("SELECT stage,batch_no FROM import_batches WHERE run_id=%s AND error IS NULL",
                              (run,)).fetchall())
    stages = [("dav_price_raw", raw(paths[0], run)), ("dav_otc_raw", raw(paths[1], run)),
              ("medicines", products(meds, run)), ("packages", iter(skus))]
    log = """INSERT INTO import_batches(run_id,stage,batch_no,row_count,error)
             VALUES (%s,%s,%s,%s,%s) ON CONFLICT(run_id,stage,batch_no)
             DO UPDATE SET error=excluded.error,updated_at=now(),row_count=excluded.row_count"""
    for stage, records in stages:
        number = 0
        while rows := list(islice(records, size)):
            number += 1
            if (stage, number) in done:
                continue
            key = (run, stage, number, len(rows))
            try:
                with db.transaction():
                    write(db, stage, rows)
                    db.execute(log, (*key, None))
                    used = db.execute("SELECT pg_database_size(current_database())").fetchone()[0]
                    if used > 450_000_000:
                        raise RuntimeError("Database size exceeds import budget")
                print(stage, number, len(rows), used, flush=True)
            except Exception as exc:
                if not db.closed:
                    with db.transaction():
                        db.execute(log, (*key, type(exc).__name__))
                raise
    with db.transaction():
        verify(db, run)
        db.execute("UPDATE import_runs SET published_at=now() WHERE id=%s", (run,))


if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument("folder", type=Path)
    parser.add_argument("--batch-size", type=int, default=1000)
    args = parser.parse_args()
    if args.batch_size < 1:
        parser.error("Expected positive batch size")
    try:
        with engine.connect() as conn:
            ingest(conn.connection.driver_connection, args.folder, args.batch_size)
    finally:
        engine.dispose()
