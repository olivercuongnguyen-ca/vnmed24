"""Build a separate, traceable DAV review snapshot. No DB connection."""
import argparse
import csv
import json
import re
import sys
import unicodedata
from collections import Counter, defaultdict
from datetime import datetime
from decimal import Decimal
from pathlib import Path
from tempfile import TemporaryDirectory

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "backend"))
from app import dav

REG, NAME, ING, STRENGTH, FORM, MAKER = dav.PRODUCT
PACK, UNIT = dav.PACK
PRICE, DATE = "giaBanBuonDuKien", "ngayKK_KKL"
FIELDS = dav.PRODUCT + dav.PACK
GAPS = [(STRENGTH,), (FORM,), (STRENGTH, FORM)]
COUNTRIES = dict(zip("India Germany Spain Greece France Italy Vietnam".split(),
                     ("Ấn Độ", "Đức", "Tây Ban Nha", "Hy Lạp", "Pháp", "Ý", "Việt Nam")))


def normalized(value):
    text = "".join(c for c in value if unicodedata.category(c) != "Cf")
    return dav.key(dav.clean(text))


def loose(value):
    # For triage only. Punctuation can change a dosage.
    return re.sub(r"[\W_]+", "", normalized(value))


def changes(group, transform):
    return [f for f in dav.PRODUCT[1:] if len({transform(r[f]) for r in group}) > 1]


def classify(group):
    fields = changes(group, loose)
    return "G01" if not fields else "G02" if fields == [MAKER] else "G03"


def registration(value):
    match = re.fullmatch(r"(\d{12})\s*\(([A-Z]+-\d+-\d+)\)", value)
    if match:
        return "paired", *match.groups()
    if not value:
        return "empty", "", ""
    return ("document" if "QLD" in value else "other"), "", ""


def match_key(r, missing):
    return tuple(dav.key(r[f]) for f in FIELDS if f not in missing)


def latest_conflict(records):
    latest = max(r[DATE] for r in records)
    return len({Decimal(r[PRICE]) for r in records if r[DATE] == latest}) > 1


def maker_details(text):
    # Only split explicitly labelled roles and addresses.
    sites = re.split(r";\s*(?=Cơ sở [^;:]+:)", text, flags=re.I)
    first = re.sub(r"^Cơ sở sản xuất:\s*", "", sites[0], flags=re.I)
    address = re.search(r"\s*\(Địa chỉ\s*:\s*([^()]+)\)$", first, re.I)
    if address:
        return first[:address.start()], address[1].strip(), "; ".join(sites[1:])
    return first, "", "; ".join(sites[1:])


def save(folder, name, data):
    with (folder / (name + ".csv")).open("w", newline="", encoding="utf-8-sig") as file:
        writer = csv.writer(file)
        fields = list(data[0])
        writer.writerow(fields)
        for row in data:
            if row.keys() != data[0].keys():
                raise ValueError(name)
            writer.writerow(["'" + v if isinstance(v, str) and v.lstrip().startswith(
                ("=", "+", "-", "@")) else v for v in (row[f] for f in fields)])


def build(folder, out):
    report, meds, skus = dav.load(folder)
    prices, otc = [folder / name for name in dav.FILES]
    accepted = defaultdict(list)
    candidates = defaultdict(lambda: defaultdict(list))
    history, missing_rows, review, otc_rows = [], [], [], []
    otc_index = defaultdict(list)
    for n, r in enumerate(dav.rows(otc, dav.OTC + ("ngayHetHanSoDangKy",)), 1):
        item = dict(otc_row=n, **r)
        otc_rows.append(item)
        for code in sorted({r[REG].upper(), r["soDangKyCu"].upper()} - {""}):
            otc_index[code].append(item)
    save(out, "otc_evidence", otc_rows)

    for n, r in enumerate(dav.rows(prices, dav.PRICE), 1):
        original = r[REG]
        r[REG] = original.upper()
        reason = dav.exclusion(r)
        row = dict(source_row=n, original_registration=original, **r,
                   medicine_code="", sku_code="", status=reason or "history")
        history.append(row)
        if not reason:
            parts = tuple(dav.key(r[f]) for f in FIELDS)
            row["medicine_code"] = "DAV-" + dav.digest(parts[:-2])[:24]
            row["sku_code"] = "SKU-" + dav.digest(parts)[:20]
            row[DATE] = datetime.fromisoformat(r[DATE])
            accepted[row["sku_code"]].append(row)
            for gap in GAPS:
                candidates[gap, match_key(r, gap)][tuple(dav.key(r[f]) for f in gap)].append(n)
        elif reason == "incomplete_product":
            missing_rows.append(row)
        elif reason == "registration":
            kind, new, old = registration(r[REG])
            review.append(dict(source_row=n, registration=original, name=r[NAME],
                               reason=kind, proposed_new=new, proposed_old=old, otc_rows=""))

    proposals = Counter()
    queue = []
    for row in missing_rows:
        gap = tuple(f for f in FIELDS if not row[f])
        options = candidates.get((gap, match_key(row, gap)), {})
        proposals["other" if gap not in GAPS else "none" if not options else
                  "single" if len(options) == 1 else "multiple"] += 1
        evidence = [dict(values={f: history[ids[0]-1][f] for f in gap}, source_rows=ids)
                    for ids in options.values()]
        queue.append(dict(source_row=row["source_row"], **{f: row[f] for f in FIELDS},
                          missing="|".join(gap), candidates=len(options),
                          evidence=json.dumps(evidence, ensure_ascii=False), decision="pending"))
    save(out, "missing_fields", queue)

    products, groups, packs = [], defaultdict(list), []
    for code, name, _, strength, form, _, reg, ing, maker, country, otc_class, _ in meds:
        base = dict(zip(dav.PRODUCT, (reg, name, ing, strength, form, maker)))
        company, address, roles = maker_details(maker)
        product = dict(medicine_code=code, **base, country=country, classification=otc_class,
                       country_standard=COUNTRIES.get(country, country),
                       maker_name=company, address=address, other_sites=roles,
                       **{f+"_key": normalized(base[f]) for f in dav.PRODUCT[1:]})
        products.append(product)
        groups[reg].append(product)
    save(out, "medicines_clean", products)

    by_reg = defaultdict(list)
    ties = set()
    for sku, code, pack, unit, external, url, _, date, _, price in skus:
        records = accepted[sku]
        winner = max(records, key=lambda r: (r[DATE], int(r["id"])))
        if (winner["medicine_code"], int(winner["id"]), winner[DATE], Decimal(winner[PRICE])) != (
                code, external, date, price):
            raise ValueError(f"SKU mismatch: {sku}")
        conflict = latest_conflict(records)
        if conflict:
            ties.add(sku)
        for r in records:
            if conflict and r[DATE] == date:
                r["status"] = "conflict"
            elif r is winner:
                r["status"] = "selected"
        item = dict(registration=winner[REG], medicine_code=code, sku_code=sku,
                    pack=pack, unit=unit, pack_key=re.sub(r"(?<=\d)\s*[x×]\s*(?=\d)", "x",
                    normalized(pack)), unit_key=normalized(unit), price="" if conflict else price,
                    declared_at=date, source_row="" if conflict else winner["source_row"],
                    external_id="" if conflict else external,
                    url=url, status=winner["status"])
        packs.append(item)
        by_reg[winner[REG]].append(item)
    save(out, "skus_clean", packs)
    save(out, "price_history", history)
    save(out, "source_mapping", [{k: r[k] for k in ("source_row", "id", REG, "medicine_code",
                                                   "sku_code", "status")} for r in history])

    registrations, duplicates, makers, prices_to_check = [], [], [], []
    counts = Counter()
    for reg, group in sorted(groups.items()):
        refs = otc_index.get(reg, [])
        ref_ids = "|".join(str(o["otc_row"]) for o in refs)
        warning = any(o["isHetHan"] == "True" or o["isDaRutSoDangKy"] == "True" for o in refs)
        counts["otc_matches"] += bool(refs)
        if warning:
            counts["flags"] += 1
            review.append(dict(source_row="", registration=reg, name=group[0][NAME],
                               reason="otc_flag", proposed_new="", proposed_old="", otc_rows=ref_ids))
        category = classify(group) if len(group) > 1 else ""
        if category:
            counts[category] += 1
            diff = changes(group, dav.key)
            for prod in group:
                record = dict(category=category, differences="|".join(diff), **prod)
                duplicates.append(record)
                if MAKER in diff:
                    makers.append(record)
        items = by_reg[reg]
        values = defaultdict(set)
        for item in items:
            if item["price"] != "":
                values[dav.key(item["pack"]), item["unit"]].add(item["price"])
        different = len(set().union(*values.values())) > 1
        same_pack = any(len(v)>1 for v in values.values())
        counts["different"] += different
        counts["same_pack"] += same_pack
        counts["multi_diff"] += bool(category and different)
        counts["multi_pack"] += bool(category and same_pack)
        for item in items:
            if item["sku_code"] in ties:
                for r in accepted[item["sku_code"]]:
                    if r["status"] == "conflict":
                        prices_to_check.append({**item, "price": r[PRICE], "source_row": r["source_row"],
                                                "external_id": r["id"], "url": r["source_url"],
                                                "same_pack_different_price": True})
            elif different:
                prices_to_check.append(dict(**item, same_pack_different_price=
                    len(values[dav.key(item["pack"]), item["unit"]]) > 1))
        registrations.append(dict(registration=reg, products=len(group), skus=len(items),
                                  category=category, different_prices=different,
                                  same_pack_different_price=same_pack, otc_rows=ref_ids,
                                  otc_signal="review" if warning else "matched" if refs else "unknown"))
    save(out, "registrations", registrations)
    save(out, "duplicates", duplicates)
    save(out, "manufacturer_review", makers)
    save(out, "price_review", prices_to_check)
    save(out, "registration_review", review)

    actual = (len(history), len(otc_rows), len(products), len(packs), len(accepted), len(groups),
              len(queue), len(review)-counts["flags"], counts["G01"], counts["G02"], counts["G03"])
    if actual != (40389, 5248, 19132, 20480, 20480, 17859, 11592, 2807, 107, 154, 859):
        raise ValueError(f"Unexpected snapshot counts: {actual}")
    stats = Counter(r["status"] for r in history)
    conflicts = [r for r in history if r["status"] == "conflict"]
    details = "\n".join(f"- {r[NAME]} ({r[REG]}) · dòng {r['source_row']} · "
                        f"{r[PRICE]} đ/{r[UNIT]} · {r[DATE]}" for r in conflicts)
    summary = f"""# Đối soát DAV tháng 12/2026 · Đợt 1

**17.859 nhóm SĐK** từ 19.132 sản phẩm, giữ 20.480 SKU. Giảm 1.273 dòng ở cấp nhóm.
Chưa hợp nhất vật lý, chưa thay đổi giá bán hoặc công bố lên Supabase.

| Chỉ tiêu | Số lượng |
|---|---:|
| Dòng giá đầu vào và lịch sử | {len(history)} |
| Dòng OTC có thể truy ngược | {len(otc_rows)} |
| Kê khai không còn hiệu lực | {stats['inactive']} |
| SĐK trống hoặc ngoài mẫu | {stats['registration']} |
| Thiếu trường bắt buộc | {len(queue)} |
| Lỗi ngày | {stats['date']} |
| Giá được chọn | {stats['selected']} |
| Kê khai cũ cùng SKU | {stats['history']} |
| SKU có nhiều giá tại thời điểm mới nhất, để trống giá | {len(ties)} |

## Giá cần xác minh trước khi dùng

Các dòng dưới đây cùng thời điểm mới nhất trong một SKU. Đã giữ cả hai trong price_review.csv và bỏ trống giá tại skus_clean.csv.

{details}

## Hàng đợi nghiệp vụ

- 1.120 SĐK nhiều sản phẩm. G01 có {counts['G01']} nhóm tương đương khi bỏ ký tự phân cách, G02 có {counts['G02']} nhóm còn khác nhà sản xuất, G03 có {counts['G03']} nhóm còn khác thông tin sản phẩm. Phân loại để rà soát, không dùng để tự gộp.
- Trong nhóm nhiều sản phẩm có {counts['multi_diff']} SĐK khác giá, gồm {counts['multi_pack']} SĐK có chênh lệch cùng quy cách và đơn vị. Trên toàn danh mục với giá đã chọn, hai số tương ứng là {counts['different']} và {counts['same_pack']}. Chênh lệch giữa các quy cách có thể hợp lý. Xung đột cùng thời điểm nêu trên được tính riêng.
- Thiếu dạng bào chế hoặc hàm lượng có {proposals['single']} dòng khớp một phương án, {proposals['multiple']} dòng khớp nhiều và {proposals['none']} dòng chưa có. {proposals['other']} dòng thiếu trường khác. Chưa tự điền trường nào.
- Đối chiếu SĐK hiện tại hoặc cũ với OTC có {counts['otc_matches']} nhóm khớp mã, {counts['flags']} nhóm có cờ cần kiểm tra. Còn {len(groups)-counts['otc_matches']} nhóm chưa xác định. Khớp mã chưa chứng minh hiệu lực đăng ký. Không có hạn sử dụng từng lô.

## Cách kiểm tra

Nhập CSV UTF-8 vào Excel với cột SĐK và ID kiểu văn bản để giữ số 0 đầu. Dấu nháy đơn bảo vệ ô có ký tự đầu dễ bị hiểu là công thức. Bản gốc nằm trong hai CSV nguồn.

1. Tra registrations.csv theo SĐK, xem từng medicine_code trong medicines_clean.csv và sku_code trong skus_clean.csv. Các cột key chỉ dùng để so sánh. Tên nước ngoài bảng quy đổi và mô tả nhiều cơ sở giữ nguyên.
2. Mở duplicates.csv và manufacturer_review.csv để so sánh biến thể. Giá trong price_review.csv có cờ same_pack_different_price. Nếu giá xung đột, tra toàn bộ dòng conflict theo SKU trong price_history.csv.
3. Kiểm tra missing_fields.csv theo evidence. Mỗi đề xuất liệt kê trường, giá trị và dòng bằng chứng. Đối chiếu các mã bất thường và cờ OTC trong registration_review.csv với otc_evidence.csv qua otc_rows. Các số dòng bắt đầu từ 1 sau tiêu đề.
4. source_mapping.csv ánh xạ từng dòng giá sang trạng thái và mã cũ. Dòng bị loại giữ nguyên lý do, không gán SKU giả. Không dùng kết quả chờ duyệt để tự chọn thuốc.

## Nguồn đã kiểm SHA-256

"""
    for name, checksum in report["checksums"].items():
        summary += f"- {name} — {checksum}\n"
    (out / "cleaning_report.md").write_text(summary, encoding="utf-8")
    print(actual, stats, counts, proposals, len(ties))


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("folder", type=Path)
    parser.add_argument("--out", type=Path, default=Path(".local/dav-clean"))
    args = parser.parse_args()
    if args.out.exists():
        parser.error("Output already exists. Choose a new --out directory.")
    args.out.parent.mkdir(parents=True, exist_ok=True)
    with TemporaryDirectory(dir=args.out.parent) as tmp:
        result = Path(tmp) / "snapshot"
        result.mkdir()
        build(args.folder, result)
        result.rename(args.out)


if __name__ == "__main__":
    main()
