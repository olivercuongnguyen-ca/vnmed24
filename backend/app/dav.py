"""Pinned DAV snapshots. Only pass normalized records to PostgreSQL."""
import csv
import hashlib
import io
import re
import unicodedata
from collections import Counter, defaultdict
from datetime import datetime
from decimal import Decimal
from pathlib import Path


FILES = {
    "dav_rag_20261223_225237_841091.csv": "582859dfbf2adf8c7a0638a698ad342b96521c9ffef1dcfc9e47f3cd168b2dbf",
    "dav_otc_rag_20261224_113730_767796.csv": "1cab3158cf2106f62fc718c0dc368ebd75118ce026d718051a55d990e6ac82af",
}
VERSION = "dav-v1"
PRODUCT = ("soDangKy", "tenThuoc", "hoatChat", "hamLuong", "dangBaoChe", "doanhNghiepSanXuat")
PACK = ("quyCachDongGoi", "donViTinh")
PRICE = PRODUCT + PACK + ("giaBanBuonDuKien", "ngayKK_KKL", "isHieuLuc", "isActive",
                           "isDeleted", "nuocSanXuat", "id")
OTC = ("soDangKy", "soDangKyCu", "tenThuoc", "hoatChatChinh", "hamLuong",
       "dangBaoChe", "tenCongTySanXuat", "isHetHan", "isDaRutSoDangKy", "id")


def clean(value):
    value = " ".join(unicodedata.normalize("NFC", value).split())
    return "" if value.casefold() in {"#n/a", "n/a", "null", "-", "none"} else value


def key(value):
    return re.sub(r"(?<=\d) (?=mg\b|ml\b|g\b|mcg\b)", "", value.casefold())


def digest(parts):
    return hashlib.sha256("\x1f".join(parts).encode()).hexdigest()


def rows(path, fields):
    with path.open("rb") as f:
        if hashlib.file_digest(f, "sha256").hexdigest() != FILES[path.name]:
            raise ValueError(f"Checksum mismatch: {path.name}")
        f.seek(0)
        reader = csv.reader(io.TextIOWrapper(f, encoding="utf-8-sig", newline=""))
        header = [col.removeprefix("dav_").split(".")[-1] for col in next(reader)]
        indexes = {k: header.index(k) for k in fields + ("source_url", "crawled_at")}
        for line in reader:
            if len(line) != len(header):
                raise ValueError(f"Malformed CSV near {reader.line_num}")
            yield {k: clean(line[i]) for k, i in indexes.items()}


def exclusion(row):
    if any(row[k] != v for k, v in (("isHieuLuc", "True"), ("isActive", "True"), ("isDeleted", "False"))):
        return "inactive"
    if not re.fullmatch(r"\d{12}|[A-Z]+-\d+-\d+", row["soDangKy"]):
        return "registration"
    if not all(row[k] for k in PRODUCT + PACK):
        return "incomplete_product"
    price = row["giaBanBuonDuKien"]
    if not re.fullmatch(r"\d+(\.\d+)?", price) or Decimal(price) <= 0:
        return "price"
    try:
        if not datetime.fromisoformat(row["ngayKK_KKL"]).tzinfo:
            return "date"
    except ValueError:
        return "date"


def load(folder=Path("/dav")):
    prices, otc = [folder / name for name in FILES]
    candidates = defaultdict(list)
    positive = 0
    for n, row in enumerate(rows(otc, OTC), 1):
        if row["isHetHan"] != "False" or row["isDaRutSoDangKy"] == "True":
            continue
        positive += 1
        for reg in {row["soDangKy"], row["soDangKyCu"]} - {""}:
            detail = tuple(key(row[k]) for k in OTC[2:7])
            candidates[(key(reg), *detail)].append(row["id"])
    skipped = Counter()
    winners = {}
    accepted = 0
    for count, row in enumerate(rows(prices, PRICE), 1):
        row["soDangKy"] = row["soDangKy"].upper()
        reason = exclusion(row)
        if reason:
            skipped[reason] += 1
            continue
        accepted += 1
        product = tuple(key(row[k]) for k in PRODUCT)
        sku = product + tuple(key(row[k]) for k in PACK)
        rank = (datetime.fromisoformat(row["ngayKK_KKL"]), int(row["id"]))
        if sku not in winners or rank > winners[sku][0]:
            winners[sku] = (rank, row)
    if (count, n) != (40389, 5248):
        raise ValueError("Unexpected DAV row counts")
    meds, skus = {}, []
    for sku, ((declared, external), row) in sorted(winners.items()):
        product = sku[:-2]
        matched = candidates.get(product, [])
        evidence = matched[0] if len(matched) == 1 else None
        med = "DAV-" + digest(product)[:24]
        meds.setdefault(med, (med, row["tenThuoc"], product[1], row["hamLuong"],
                              row["dangBaoChe"], sku[-1], row["soDangKy"], row["hoatChat"],
                              row["doanhNghiepSanXuat"], row["nuocSanXuat"],
                              "OTC" if evidence else "UNKNOWN", "DAV"))
        price = Decimal(row["giaBanBuonDuKien"])
        skus.append(("SKU-" + digest(sku)[:20], med, row["quyCachDongGoi"], sku[-1],
                     external, row["source_url"], row["crawled_at"], declared, evidence, price))
    report = dict(version=VERSION, checksums=FILES, rows=count+n, price_rows=count,
                  accepted=accepted, rejected=dict(skipped), merged=accepted-len(skus),
                  otc_rows=n, otc_eligible=positive, otc_excluded=n-positive,
                  medicines=len(meds), skus=len(skus), otc_products=sum(m[-2]=="OTC" for m in meds.values()))
    return report, meds.values(), skus


def fold(text):
    text = unicodedata.normalize("NFD", text.casefold().replace("đ", "d"))
    return " ".join("".join(c for c in text if not unicodedata.combining(c)).split())
