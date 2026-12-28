"""Build a clean, traceable draft RAG drug catalog from DAV CSV + openFDA 14/14 zip partitions.

No external packages required (Python stdlib only).
All generated entries have status="draft" (no reviewer approval) to comply with BR-05.
"""
from __future__ import annotations

import argparse
import csv
import glob
import html
import json
import re
import zipfile
from collections import Counter, defaultdict
from datetime import date
from pathlib import Path

SALT_WORDS = {
    "natri",
    "sodium",
    "kali",
    "potassium",
    "calci",
    "calcium",
    "hydroclorid",
    "hydrochloride",
    "hcl",
    "maleat",
    "maleate",
    "besylat",
    "besylate",
    "tartrat",
    "tartrate",
    "succinat",
    "succinate",
    "fumarat",
    "fumarate",
    "sulfat",
    "sulfate",
    "acetat",
    "acetate",
    "citrat",
    "citrate",
    "mesylat",
    "mesylate",
    "dihydrat",
    "dihydrate",
    "monohydrat",
    "monohydrate",
    "trihydrat",
    "trihydrate",
    "khan",
    "anhydrous",
    "proxetil",
    "axetil",
    "pivoxil",
    "trizet",
    "erbumine",
    "trometamol",
}

TAG_RE = re.compile(r"<[^>]+>")
PAREN_RE = re.compile(r"\([^)]*\)")
STRENGTH_RE = re.compile(r"\b\d+(?:[.,]\d+)?\s*(?:mg|g|mcg|µg|ug|ml|iu|ui|%)(?:\s*/\s*\d*(?:[.,]\d+)?\s*(?:mg|g|ml|l))?\b", re.I)
WS_RE = re.compile(r"\s+")


def strip_html(text: str) -> str:
    if not text:
        return ""
    cleaned = html.unescape(TAG_RE.sub(" ", text))
    return WS_RE.sub(" ", cleaned).strip()


def normalize_ingredient(raw: str, aliases: dict[str, str]) -> str:
    """Normalize a Vietnamese active ingredient string to an INN/USAN match key."""
    if not raw:
        return ""
    s = strip_html(raw).lower()
    # Strip parenthetical notes like "(dưới dạng ...)"
    s = PAREN_RE.sub(" ", s)
    # Strip embedded strength values like "200mg", "7,5mg"
    s = STRENGTH_RE.sub(" ", s)
    # Replace punctuation with spaces
    s = re.sub(r"[^a-z0-9à-ỹ\s-]", " ", s)
    tokens = [t for t in s.split() if t and t not in SALT_WORDS and not t.isdigit()]
    if not tokens:
        return ""
    key = " ".join(tokens).strip("-")
    if key in aliases:
        return aliases[key]
    # Also try single-word match on first token (e.g., "meloxicam" after stripping qualifiers)
    if tokens[0] in aliases:
        return aliases[tokens[0]]
    # Mild spelling normalization: VN drugs often drop trailing 'e'
    if key.endswith(("olon", "azol", "pril", "sartan", "statin", "tin", "in", "id", "am", "im")):
        candidate = key + "e"
        if candidate in aliases:
            return aliases[candidate]
    return key


def is_single_ingredient(raw: str) -> bool:
    s = strip_html(raw)
    return bool(s) and not any(sep in s for sep in ["+", ";"]) and "," not in PAREN_RE.sub("", s)


def load_otc_index(otc_csv: Path, aliases: dict[str, str]) -> tuple[set[str], set[str], dict]:
    """Load DAV OTC list to tag active OTC active ingredients and track expired/withdrawn SĐK."""
    active_otc_keys: set[str] = set()
    invalid_sdks: set[str] = set()
    total = 0
    active = 0
    expired_or_withdrawn = 0
    if not otc_csv.exists():
        return active_otc_keys, invalid_sdks, {"otc_file_found": False, "otc_total_rows": 0}
    with otc_csv.open("r", encoding="utf-8-sig", errors="replace") as f:
        reader = csv.DictReader(f)
        for row in reader:
            total += 1
            sdk = strip_html(row.get("dav_soDangKy") or "")
            is_exp = (row.get("dav_isHetHan") or "").strip().lower() == "true"
            is_withdrawn = (row.get("dav_isDaRutSoDangKy") or "").strip().lower() == "true"
            if is_exp or is_withdrawn:
                expired_or_withdrawn += 1
                if sdk:
                    invalid_sdks.add(sdk)
                continue
            active += 1
            raw_hc = strip_html(row.get("dav_thongTinThuocCoBan.hoatChatChinh") or "")
            if raw_hc and is_single_ingredient(raw_hc):
                key = normalize_ingredient(raw_hc, aliases)
                if key:
                    active_otc_keys.add(key)
    stats = {
        "otc_file_found": True,
        "otc_total_rows": total,
        "otc_active_rows": active,
        "otc_expired_or_withdrawn_rows": expired_or_withdrawn,
        "otc_unique_active_single_keys": len(active_otc_keys),
    }
    return active_otc_keys, invalid_sdks, stats


def load_dav(
    dav_csv: Path,
    aliases: dict[str, str],
    invalid_sdks: set[str] | None = None,
) -> tuple[dict[str, dict], dict]:
    groups: dict[str, dict] = {}
    raw_counts: Counter[str] = Counter()
    total_rows = 0
    single_rows = 0
    skipped_invalid_sdk = 0
    raw_exact_set: set[str] = set()
    invalid_sdks = invalid_sdks or set()

    with dav_csv.open("r", encoding="utf-8-sig", errors="replace") as f:
        reader = csv.DictReader(f)
        for row in reader:
            total_rows += 1
            sdk_check = strip_html(row.get("dav_soDangKy") or "")
            if sdk_check and sdk_check in invalid_sdks:
                skipped_invalid_sdk += 1
                continue
            raw_hc = strip_html(row.get("dav_hoatChat") or "")
            if not raw_hc:
                continue
            if not is_single_ingredient(raw_hc):
                continue
            single_rows += 1
            raw_exact_set.add(raw_hc.lower())
            key = normalize_ingredient(raw_hc, aliases)
            if not key or len(key) < 3:
                continue
            raw_counts[key] += 1
            g = groups.setdefault(
                key,
                {
                    "normalized_key": key,
                    "dav_raw_names": Counter(),
                    "brand_names": Counter(),
                    "strengths": Counter(),
                    "forms": Counter(),
                    "units": Counter(),
                    "sdk_samples": [],
                    "sdk_seen": set(),
                    "row_count": 0,
                },
            )
            g["row_count"] += 1
            g["dav_raw_names"][raw_hc] += 1
            ten = strip_html(row.get("dav_tenThuoc") or "")
            hl = strip_html(row.get("dav_hamLuong") or "")
            dbc = strip_html(row.get("dav_dangBaoChe") or "")
            dvt = strip_html(row.get("dav_donViTinh") or "")
            sdk = strip_html(row.get("dav_soDangKy") or "")
            if ten:
                g["brand_names"][ten] += 1
            if hl:
                g["strengths"][hl] += 1
            if dbc:
                g["forms"][dbc] += 1
            if dvt:
                g["units"][dvt] += 1
            if sdk and sdk not in g["sdk_seen"] and len(g["sdk_samples"]) < 5:
                g["sdk_seen"].add(sdk)
                g["sdk_samples"].append(sdk)

    stats = {
        "dav_total_rows": total_rows,
        "dav_single_ingredient_rows": single_rows,
        "dav_skipped_invalid_sdk": skipped_invalid_sdk,
        "dav_unique_raw_single_names": len(raw_exact_set),
        "dav_unique_normalized_keys": len(groups),
    }
    return groups, stats


def clean_openfda_field(val) -> str:
    if not val:
        return ""
    if isinstance(val, list):
        text = " ".join(str(x) for x in val if x)
    else:
        text = str(val)
    return strip_html(text)


def scan_openfda(openfda_dir: Path, target_keys: set[str], aliases: dict[str, str]) -> tuple[dict[str, dict], dict]:
    """Stream all openFDA zip partitions, keeping the best (both sections, latest effective_time) match per key."""
    best: dict[str, dict] = {}
    zips = sorted(glob.glob(str(openfda_dir / "drug-label-*-of-0014.json.zip")))
    scanned_records = 0
    matched_records = 0

    for zp in zips:
        zname = Path(zp).name
        with zipfile.ZipFile(zp) as z:
            entry = z.namelist()[0]
            data = json.loads(z.read(entry))
            for rec in data.get("results", []):
                scanned_records += 1
                ofda = rec.get("openfda") or {}
                generic_list = [g.lower().strip() for g in ofda.get("generic_name", []) if g]
                if not generic_list:
                    continue
                usage = clean_openfda_field(rec.get("indications_and_usage"))
                storage = clean_openfda_field(rec.get("storage_and_handling"))
                if not usage:
                    continue

                # Match single-ingredient generic_name strings (exact or after stripping salt words)
                matched_keys = []
                for g in generic_list:
                    if any(sep in g for sep in [",", ";", " and ", "/"]):
                        continue
                    if g in target_keys:
                        matched_keys.append(g)
                    else:
                        ng = normalize_ingredient(g, aliases)
                        if ng in target_keys:
                            matched_keys.append(ng)
                if not matched_keys:
                    continue
                matched_keys = list(dict.fromkeys(matched_keys))
                matched_records += 1
                has_both = bool(usage and storage)
                eff = str(rec.get("effective_time") or "")
                set_id = str(rec.get("set_id") or "")
                # Prefer records with both sections, then newest effective_time, then non-empty storage
                rank = (1 if has_both else 0, eff, min(len(usage), 4000))

                for k in matched_keys:
                    prev = best.get(k)
                    if prev is None or rank > prev["_rank"]:
                        best[k] = {
                            "_rank": rank,
                            "partition_file": zname,
                            "id": rec.get("id"),
                            "set_id": set_id,
                            "effective_time": eff,
                            "generic_name": ofda.get("generic_name", []),
                            "brand_name": ofda.get("brand_name", [])[:3],
                            "route": ofda.get("route", [])[:3],
                            "dosage_forms_and_strengths": clean_openfda_field(rec.get("dosage_forms_and_strengths"))[:500],
                            "usage_en": usage[:4000],
                            "storage_en": storage[:2000],
                            "has_both": has_both,
                            "source_url": (
                                f"https://api.fda.gov/drug/label.json?search=set_id:{set_id}&limit=1"
                                if set_id
                                else "https://open.fda.gov/apis/drug/label/"
                            ),
                        }

    stats = {
        "openfda_partitions_scanned": len(zips),
        "openfda_records_scanned": scanned_records,
        "openfda_records_matched_any_key": matched_records,
        "openfda_keys_with_usage": len(best),
        "openfda_keys_with_both": sum(1 for v in best.values() if v["has_both"]),
    }
    return best, stats


def build_catalog_entries(
    dav_groups: dict[str, dict],
    ofda_matches: dict[str, dict],
    limit: int,
    require_both: bool = True,
    otc_keys: set[str] | None = None,
) -> list[dict]:
    otc_keys = otc_keys or set()
    candidates = []
    for key, g in dav_groups.items():
        m = ofda_matches.get(key)
        if not m:
            continue
        if require_both and not m["has_both"]:
            continue
        candidates.append((g["row_count"], key, g, m))

    # Rank by popularity in Vietnam DAV price-declaration database
    candidates.sort(key=lambda x: (-x[0], x[1]))
    selected = candidates[:limit] if limit > 0 else candidates

    entries = []
    today = str(date.today())
    for idx, (row_count, key, g, m) in enumerate(selected, start=1):
        code = f"MED-{idx:03d}"
        top_raw = g["dav_raw_names"].most_common(1)[0][0]
        strength = g["strengths"].most_common(1)[0][0] if g["strengths"] else "Chưa rõ"
        form = g["forms"].most_common(1)[0][0] if g["forms"] else "Chưa rõ"
        unit = g["units"].most_common(1)[0][0] if g["units"] else "đơn vị"

        sections = {
            "usage": {
                "topic": "usage",
                "body_vi": "",
                "source_excerpt": m["usage_en"],
                "language_excerpt": "en",
            }
        }
        if m["storage_en"]:
            sections["storage"] = {
                "topic": "storage",
                "body_vi": "",
                "source_excerpt": m["storage_en"],
                "language_excerpt": "en",
            }

        entries.append(
            {
                "code": code,
                "name": top_raw.title() if top_raw.islower() else top_raw,
                "normalized_ingredient": key,
                "strength": strength,
                "form": form,
                "unit": unit,
                "version": "1.0-draft",
                "title": f"Thông tin dược {top_raw} ({strength})",
                "status": "draft",
                "is_otc": key in otc_keys,
                "language": "vi+en",
                "dav_row_count": row_count,
                "dav_sdk_samples": g["sdk_samples"],
                "dav_brand_samples": [b for b, _ in g["brand_names"].most_common(5)],
                "sources": [
                    {
                        "label": "openFDA Drug Label",
                        "license": "CC0-1.0",
                        "source_url": m["source_url"],
                        "external_id": m["set_id"] or m["id"],
                        "effective_date": m["effective_time"],
                        "partition_file": m["partition_file"],
                        "retrieved_at": today,
                    },
                    {
                        "label": "DAV Cong Bo Gia Thuoc",
                        "license": "Public Portal (Bo Y Te VN)",
                        "source_url": "https://dichvucong.dav.gov.vn/congbogiathuoc/index",
                        "external_id": ", ".join(g["sdk_samples"][:3]),
                        "effective_date": "2026-12-23",
                        "retrieved_at": "2026-12-23",
                    },
                ],
                "sections": sections,
                "reviewer_id": None,
                "approved_at": None,
                "withdrawn_at": None,
            }
        )
    return entries


def main():
    parser = argparse.ArgumentParser(description="Build draft RAG drug catalog from DAV + openFDA.")
    parser.add_argument("--dav-csv", default="dataset/data_bo_yte/dav_rag_20261223_225237_841091.csv")
    parser.add_argument("--otc-csv", default="dataset/data_bo_yte/data/dav_otc_rag_20261224_113730_767796.csv")
    parser.add_argument("--openfda-dir", default="dataset/openfda")
    parser.add_argument("--alias-file", default="scripts/alias_vn_usan.json")
    parser.add_argument("--out-dir", default="knowledge/processed")
    parser.add_argument("--limit", type=int, default=50, help="Number of top VN ingredients to export (0 = all matched)")
    parser.add_argument("--allow-usage-only", action="store_true", help="Include records missing storage_and_handling")
    args = parser.parse_args()

    out_dir = Path(args.out_dir)
    out_dir.mkdir(parents=True, exist_ok=True)
    aliases = json.loads(Path(args.alias_file).read_text(encoding="utf-8"))

    print("Loading DAV OTC CSV...", flush=True)
    otc_keys, invalid_sdks, otc_stats = load_otc_index(Path(args.otc_csv), aliases)
    print(f"DAV OTC loaded: {otc_stats}", flush=True)

    print("Loading DAV CSV...", flush=True)
    dav_groups, dav_stats = load_dav(Path(args.dav_csv), aliases, invalid_sdks=invalid_sdks)
    print(f"DAV loaded: {dav_stats}", flush=True)

    print("Scanning openFDA partitions...", flush=True)
    ofda_matches, ofda_stats = scan_openfda(Path(args.openfda_dir), set(dav_groups.keys()), aliases)
    print(f"openFDA scanned: {ofda_stats}", flush=True)

    entries = build_catalog_entries(
        dav_groups,
        ofda_matches,
        limit=args.limit,
        require_both=not args.allow_usage_only,
        otc_keys=otc_keys,
    )

    catalog = {
        "schema_version": "1.0",
        "generated_at": str(date.today()),
        "license_summary": "openFDA Drug Label (CC0-1.0) + DAV Public Portal identity metadata",
        "status": "draft",
        "count": len(entries),
        "items": entries,
    }
    catalog_path = out_dir / "rag_catalog_draft.json"
    catalog_path.write_text(json.dumps(catalog, ensure_ascii=False, indent=2), encoding="utf-8")

    # Top unmatched DAV single-ingredient keys (for future alias expansion)
    unmatched = [
        {"ingredient": k, "dav_row_count": g["row_count"]}
        for k, g in dav_groups.items()
        if k not in ofda_matches
    ]
    unmatched.sort(key=lambda x: (-x["dav_row_count"], x["ingredient"]))

    report = {
        "generated_at": str(date.today()),
        "limit": args.limit,
        "require_both_sections": not args.allow_usage_only,
        "dav_stats": dav_stats,
        "otc_stats": otc_stats,
        "openfda_stats": ofda_stats,
        "exported_count": len(entries),
        "exported_otc_count": sum(1 for e in entries if e.get("is_otc")),
        "top_20_exported": [
            {"code": e["code"], "ingredient": e["normalized_ingredient"], "dav_row_count": e["dav_row_count"]}
            for e in entries[:20]
        ],
        "top_20_unmatched": unmatched[:20],
    }
    report_path = out_dir / "match_report.json"
    report_path.write_text(json.dumps(report, ensure_ascii=False, indent=2), encoding="utf-8")

    print(f"SAVED: {catalog_path} ({len(entries)} items)", flush=True)
    print(f"SAVED: {report_path}", flush=True)


if __name__ == "__main__":
    main()
