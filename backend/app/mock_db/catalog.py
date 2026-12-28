from decimal import Decimal, ROUND_CEILING
from pathlib import Path

from psycopg.types.json import Jsonb

from app.dav import FILES, VERSION, digest, load as load_dav


def load(folder=Path("/dav")):
    report, meds, skus = load_dav(folder)
    return report, meds, [
        (*row, int((row[-1] * Decimal("0.012")).to_integral_value(rounding=ROUND_CEILING)) * 100)
        for row in skus
    ]


def copy(db, table, records):
    with db.cursor().copy(f"COPY {table} FROM STDIN") as stream:
        for data in records:
            stream.write_row(data)


def store(db, catalog):
    report, meds, skus = catalog
    fingerprint = digest([VERSION, *FILES.values()])
    old = db.execute("SELECT id,fingerprint,report FROM import_runs").fetchone()
    if old:
        if old[1:] != (fingerprint, report):
            raise ValueError("Existing catalog differs; use a new mock database")
        return old[0]
    run = db.execute("INSERT INTO import_runs(fingerprint,report) VALUES (%s,%s) RETURNING id",
                     (fingerprint, Jsonb(report))).fetchone()[0]
    copy(db, """medicines(code,name,normalized_name,strength,form,unit,registration_number,
            active_ingredient,manufacturer,country,prescription_type,data_origin)""", meds)
    db.execute("""CREATE TEMP TABLE dav_load (
        sku text, med text, pack text, unit text, external_id text, url text, crawled text,
        declared timestamptz, otc_id text, price numeric, selling bigint) ON COMMIT DROP""")
    copy(db, "dav_load", skus)
    db.execute("""INSERT INTO medicine_skus(sku_code,medicine_id,packaging,sale_unit)
        SELECT sku,m.id,pack,d.unit FROM dav_load d JOIN medicines m ON m.code=d.med ORDER BY sku""")
    db.execute("""INSERT INTO medicine_sources(run_id,sku_id,external_id,source_url,crawled_at,
        declared_at,otc_external_id)
        SELECT %s,s.id,external_id,url,crawled,declared,otc_id FROM dav_load d
        JOIN medicine_skus s ON s.sku_code=d.sku""", (run,))
    db.execute("""INSERT INTO medicine_prices(sku_id,source_id,reference_price,cost_price,
        selling_price,effective_from) SELECT s.sku_id,s.id,price,price,selling,declared
        FROM dav_load d JOIN medicine_sources s USING(external_id)""")
    return run
