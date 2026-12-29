"""Local DAV review database only. Never update source products or prices."""
import csv
import hashlib
import sys
from decimal import Decimal
from pathlib import Path

from app.core.db import engine


def records(folder, name):
    with (folder / name).open(encoding="utf-8-sig", newline="") as stream:
        yield from csv.DictReader(stream)


def publish(db, folder):
    if db.info.dbname == "dav_supabase_test":
        catalog, packages, sku_table = "vnmed24.dav_catalog", "vnmed24.dav_packages", "vnmed24.medicine_skus"
        groups, statuses = "vnmed24.registration_groups_v1", "vnmed24.price_status_v1"
    elif db.info.dbname == "dav_groups_test":
        catalog, packages, sku_table = "dav.catalog", "dav.packages", "dav.pack_records"
        groups, statuses = "dav.registration_groups", "dav.price_status"
    else:
        raise ValueError("Expected an isolated DAV test database")
    for line in Path(__file__).with_name("dav_groups.sha256").read_text().splitlines():
        expected, name = line.split()
        with (folder / name).open("rb") as file:
            if hashlib.file_digest(file, "sha256").hexdigest() != expected:
                raise ValueError(f"Unexpected DAV file: {name}")
    with db.transaction():
        db.execute(f"""CREATE TABLE IF NOT EXISTS {groups} (
            registration text PRIMARY KEY, products integer NOT NULL, skus integer NOT NULL,
            category text, maker_diff boolean NOT NULL, price_diff boolean NOT NULL,
            otc_signal text NOT NULL);
            CREATE TABLE IF NOT EXISTS {statuses} (
            sku_code text PRIMARY KEY REFERENCES {sku_table},
            status text NOT NULL CHECK(status IN ('selected','conflict')));
            DELETE FROM {statuses};
            DELETE FROM {groups};""")
        makers = {r["soDangKy"] for r in records(folder, "manufacturer_review.csv")}
        with db.cursor().copy(f"COPY {groups} FROM STDIN") as stream:
            for r in records(folder, "registrations.csv"):
                code = r["registration"]
                stream.write_row((code, r["products"], r["skus"], r["category"] or None,
                                  code in makers, r["same_pack_different_price"], r["otc_signal"]))
        products = dict(db.execute(f"SELECT code,registration FROM {catalog}"))
        for r in records(folder, "medicines_clean.csv"):
            if products.pop(r["medicine_code"]) != r["soDangKy"]:
                raise ValueError("Product registration mismatch")
        prices = {sku: (med, value) for sku, med, value in db.execute(f"""
            SELECT p.sku_code,m.code,p.wholesale FROM {packages} p
            JOIN {catalog} m ON m.id=p.medicine_id""")}
        with db.cursor().copy(f"COPY {statuses} FROM STDIN") as stream:
            for r in records(folder, "skus_clean.csv"):
                code, price = prices.pop(r["sku_code"])
                if code != r["medicine_code"] or (r["price"] and Decimal(r["price"]) != price):
                    raise ValueError(f"SKU mismatch: {r['sku_code']}")
                stream.write_row((r["sku_code"], r["status"]))
        counts = db.execute(f"""SELECT count(*),sum(products),sum(skus),
            (SELECT count(*) FROM {statuses} WHERE status='selected')
            FROM {groups}""").fetchone()
        if products or prices or counts != (17859, 19132, 20480, 20479):
            raise ValueError(f"Unexpected totals: {counts}")
        print("Verified DAV groups, products, SKUs and selected prices:", counts)


if __name__ == "__main__":
    if engine.url.database != "dav_groups_test":
        raise SystemExit("Local DAV test database required")
    with engine.connect() as connection:
        publish(connection.connection.driver_connection, Path(sys.argv[1]))
