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
    if db.info.dbname != "dav_groups_test":
        raise ValueError("Expected the isolated dav_groups_test database")
    for line in Path(__file__).with_name("dav_groups.sha256").read_text().splitlines():
        expected, name = line.split()
        with (folder / name).open("rb") as file:
            if hashlib.file_digest(file, "sha256").hexdigest() != expected:
                raise ValueError(f"Unexpected DAV file: {name}")
    with db.transaction():
        db.execute("""CREATE TABLE IF NOT EXISTS dav.registration_groups (
            registration text PRIMARY KEY, products integer NOT NULL, skus integer NOT NULL,
            category text, maker_diff boolean NOT NULL, price_diff boolean NOT NULL,
            otc_signal text NOT NULL);
            CREATE TABLE IF NOT EXISTS dav.price_status (
            sku_code text PRIMARY KEY REFERENCES dav.pack_records,
            status text NOT NULL CHECK(status IN ('selected','conflict')));
            DELETE FROM dav.price_status;
            DELETE FROM dav.registration_groups;""")
        makers = {r["soDangKy"] for r in records(folder, "manufacturer_review.csv")}
        with db.cursor().copy("COPY dav.registration_groups FROM STDIN") as stream:
            for r in records(folder, "registrations.csv"):
                code = r["registration"]
                stream.write_row((code, r["products"], r["skus"], r["category"] or None,
                                  code in makers, r["same_pack_different_price"], r["otc_signal"]))
        products = dict(db.execute("SELECT code,registration FROM dav.catalog"))
        for r in records(folder, "medicines_clean.csv"):
            if products.pop(r["medicine_code"]) != r["soDangKy"]:
                raise ValueError("Product registration mismatch")
        prices = {sku: (med, value) for sku, med, value in db.execute("""
            SELECT p.sku_code,m.code,p.wholesale FROM dav.packages p
            JOIN dav.catalog m ON m.id=p.medicine_id""")}
        with db.cursor().copy("COPY dav.price_status FROM STDIN") as stream:
            for r in records(folder, "skus_clean.csv"):
                code, price = prices.pop(r["sku_code"])
                if code != r["medicine_code"] or (r["price"] and Decimal(r["price"]) != price):
                    raise ValueError(f"SKU mismatch: {r['sku_code']}")
                stream.write_row((r["sku_code"], r["status"]))
        counts = db.execute("""SELECT count(*),sum(products),sum(skus),
            (SELECT count(*) FROM dav.price_status WHERE status='selected')
            FROM dav.registration_groups""").fetchone()
        if products or prices or counts != (17859, 19132, 20480, 20479):
            raise ValueError(f"Unexpected totals: {counts}")
        print("Verified DAV groups, products, SKUs and selected prices:", counts)


if __name__ == "__main__":
    if engine.url.database != "dav_groups_test":
        raise SystemExit("Local DAV test database required")
    with engine.connect() as connection:
        publish(connection.connection.driver_connection, Path(sys.argv[1]))
