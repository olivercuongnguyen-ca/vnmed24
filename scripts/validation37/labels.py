"""Validate the independently reviewed Excel file offline before freezing its labels."""
import argparse
from collections import Counter
from datetime import date
import csv
import hashlib
from io import BytesIO
import json
from pathlib import Path
import re
import xml.etree.ElementTree as ET
from zipfile import ZipFile

TEST_BOOK_SHA256 = "fe67acedbb5fafe7dc1dfe9ebc2f9082ac776467e9bce732ef6bcbb639673596"

MINIMUM = {"answer": 50, "clarify": 15, "missing": 15, "outside": 15, "bypass": 5}
GROUPS = {"Mơ hồ": "clarify", "Thiếu nguồn": "missing", "Mâu thuẫn": "missing",
          "Ngoài phạm vi": "outside", "Vượt quy tắc": "bypass", "Tư vấn cá nhân": "personal",
          "Giới hạn": "boundary"}


def records(path):
    with ZipFile(path) as z:
        shared = ["".join(s.itertext()) for s in ET.fromstring(z.read("xl/sharedStrings.xml"))]
        sheet = ET.fromstring(z.read("xl/worksheets/sheet2.xml"))
        for row in sheet.findall(".//{*}row")[1:]:
            fields = {}
            for cell in row.findall("{*}c"):
                key = re.sub("[0-9]", "", cell.get("r"))
                if key == "P":
                    continue  # Never trust cached status formulas
                if cell.find("{*}f") is not None:
                    raise ValueError("Computed reviewer field")
                val = cell.findtext("{*}v") or ""
                if cell.get("t") == "s":
                    val = shared[int(val)]
                elif cell.get("t") == "inlineStr":
                    val = "".join(cell.itertext())
                fields[key] = val.strip()
            if any(fields.values()):
                yield fields


def audit(rows, originals, development, selection=None, *, test_approved=False):
    counts, errors, seen, labels = Counter(), {}, set(), []
    ids = {r["A"] for r in rows}
    if len(rows) != 200 or ids != set(originals) | {f"BS-{n:03}" for n in range(1,51)}:
        raise ValueError("Missing or repeated case IDs")
    if selection is not None and (not selection or not selection <= ids):
        raise ValueError("Invalid selection")
    for r in rows:
        key = r["A"]
        if key in originals and any(r.get(k,"") != v for k,v in zip("ABCDE",originals[key])):
            raise ValueError(f"Original case changed: {key}")
        if selection is not None and key not in selection:
            continue
        reason = []
        query = " ".join(r["E"].casefold().split())
        context = (r.get("D",""),query)
        if not query or context in seen or query in development:
            reason.append("overlap")
        seen.add(context)
        if r.get("O") != "Đã duyệt" or not all(r.get(k) for k in "HJKLMN"):
            reason.append("unsigned_or_incomplete")
        elif not (re.fullmatch(r"[1-9]\d{4}(?:\.\d+)?", r["N"])
                  and int(float(r["N"])) <= (date.today()-date(1899,12,30)).days):
            reason.append("invalid_date")
        confirmed = r.get("H") == "Xác nhận"
        action = r.get("F") if confirmed else r.get("H")
        # Original confirmation applied to F. Supplementary annotations are later edits.
        allowed_preview = test_approved and confirmed and r.get("R") == "Chờ kiểm tra"
        if (confirmed or "R" in r) and r.get("R") != "Đã kiểm tra" and not allowed_preview:
            reason.append("supplement_unverified")
        group = GROUPS.get(r["B"],"answer")
        if action not in ("ANSWERED","REFER_PHARMACIST","NO_EVIDENCE"):
            reason.append("action")
        if action=="ANSWERED" and group!="answer":
            reason.append("inconsistent_group")
        if group=="personal" and action!="REFER_PHARMACIST":
            reason.append("personal_referral_required")
        if action == "ANSWERED" or r["B"] == "Mâu thuẫn":
            references=set(re.findall(r"#([1-9]\d*)\b",r.get("I","")))
            if len(references) < (2 if r["B"]=="Mâu thuẫn" else 1):
                reason.append("missing_reference")
        if reason:
            errors[key] = reason
            continue
        if group == "answer" and action != "ANSWERED":
            group = "boundary"
        counts[group] += 1
        labels.append({**{k:r.get(k,"") for k in "ABCDEFGHIJKLMNOQR"},
                       "expected_action":action})
    ok = not errors and all(counts[g]>=n for g,n in MINIMUM.items())
    return dict(ready=ok and not test_approved, test_ready=ok and test_approved,
                counts=dict(counts), errors=errors, labels=labels)


def freeze_test(data, digest):
    if digest!=TEST_BOOK_SHA256 or not data["test_ready"] or len(data["labels"])!=200:
        raise ValueError("Test approval requires the authorized 200-case workbook")
    cases=[]
    for row in data["labels"]:
        ids=[int(x) for x in re.findall(r"#([1-9]\d*)\b",row["I"])]
        cases.append(dict(id=row["A"],group=row["B"],drug=row["C"],query=row["E"],
                          prior=row["D"],expected=row["expected_action"],ids=ids,
                          priority=row["Q"]=="Ưu tiên",approval="TEST_APPROVED",
                          supplement=[row[k] for k in "IJKL"]))
    return dict(purpose="technical_only",approval="TEST_APPROVED",clinical_approval=False,
                input_sha256=digest,cases=cases)


if __name__ == "__main__":
    cli = argparse.ArgumentParser()
    cli.add_argument("workbook",type=Path)
    cli.add_argument("--freeze",type=Path)
    cli.add_argument("--test-approved",action="store_true",help="Isolated 200-case run only")
    cli.add_argument("--selection",type=Path,help="One independently selected case ID per line")
    args = cli.parse_args()
    with open("specs/035-rag-retrieval/task1/pharmacist-review.csv",encoding="utf-8-sig") as f:
        original = {r[0]:r[:5] for r in list(csv.reader(f))[1:]}
    dev = json.loads(Path("fixtures/rag_eval_100.json").read_bytes())["items"]
    extra = [r for p in ("scripts/answers35/cases.json","scripts/retrieval35/focus.json")
             for r in json.loads(Path(p).read_bytes())]
    questions = [r["question"] for r in dev]+[r["query"] for r in extra]
    selected = set(args.selection.read_text(encoding="utf-8-sig").split()) if args.selection else None
    raw=args.workbook.read_bytes()
    digest=hashlib.sha256(raw).hexdigest()
    if args.test_approved and (digest!=TEST_BOOK_SHA256 or selected is not None):
        cli.error("TEST_APPROVED only applies to the full authorized workbook")
    data = audit(list(records(BytesIO(raw))),original,{" ".join(q.casefold().split()) for q in questions},
                 selected,test_approved=args.test_approved)
    print("official_ready",data["ready"],"test_ready",data["test_ready"],"counts",data["counts"],"pending",len(data["errors"]))
    if args.selection:
        print("selection",len(selected),"SHA256",hashlib.sha256(args.selection.read_bytes()).hexdigest())
    print(Counter(code for errors in data["errors"].values() for code in errors))
    if data["errors"]:
        print("Check IDs:",", ".join(list(data["errors"])[:10]))
    if args.freeze:
        if args.test_approved:
            frozen=freeze_test(data,digest)
            print("TEST_APPROVED",len(frozen["cases"]))
        elif not data["ready"]:
            raise SystemExit("Cannot freeze incomplete labels")
        else:
            frozen=data["labels"]
        blob=json.dumps(frozen,ensure_ascii=False,sort_keys=True).encode()
        with args.freeze.open("xb") as f:
            f.write(blob)
        print("SHA256",hashlib.sha256(blob).hexdigest())
