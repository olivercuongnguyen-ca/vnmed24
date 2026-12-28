"""Paired, development-only comparison with archived P0 extract calls."""
from collections import Counter
from math import ceil
from time import monotonic
import json
import unicodedata

from .chat_extract import FIELDS, PROMPT, SCHEMA, predict_page
from .common import DATA, LOCAL, entries, read, save, sha
from .local import MODEL, PROJECTOR, server

BASE = DATA / "synthetic"
VERSION = sha((MODEL + PROJECTOR + PROMPT + json.dumps(SCHEMA)).encode())[:12]
OUT = LOCAL / "chat-bench" / VERSION


def normalize(value):
    return " ".join(unicodedata.normalize("NFC", str(value or "")).casefold().split())


def report(rows):
    result = {}
    for group in ("p0", "chat"):
        metrics = Counter()
        times = []
        for row in rows:
            key = row["id"] + ".json"
            data = read((BASE/"results/raw" if group == "p0" else OUT) / key)
            if data["sha256"] != row["sha256"]:
                raise ValueError("Image hash mismatch")
            expected = read(BASE/"private/expected"/key)["medications"]
            predicted = data.get("extract", {}).get("medications", [])
            valid = isinstance(predicted, list) and all(
                isinstance(r,dict) and all(k in r and (r[k] is None or isinstance(r[k],str)) for k in FIELDS)
                for r in predicted)
            if not valid:
                predicted = []
            metrics["pages"] += 1
            metrics["lines"] += len(expected)
            metrics["schema_pages"] += int(valid and bool(predicted))
            metrics["extra_lines"] += max(0,len(predicted)-len(expected))
            correct = 0
            for idx, gold in enumerate(expected):
                hit = predicted[idx] if idx < len(predicted) else {}
                checks = [field in hit and normalize(hit[field]) == normalize(gold[field]) for field in FIELDS]
                for field, ok in zip(FIELDS,checks):
                    metrics[field] += int(ok)
                correct += int(all(checks))
            metrics["exact_rows"] += correct
            metrics["exact_pages"] += int(correct == len(expected) == len(predicted))
            times.append(data["seconds"]["extract"])
        metrics["p95_seconds"] = round(sorted(times)[ceil(.95*len(times))-1],3)
        metrics["mean_seconds"] = round(sum(times)/len(times),3)
        result[group] = dict(metrics)
    save(OUT/"summary.json", result)
    print(json.dumps(result),flush=True)


def run():
    rows = [r for r in entries(BASE) if r["split"] == "development"]
    for i in range(0,len(rows),12):
        pending = [r for r in rows[i:i+12] if not (OUT/(r["id"]+".json")).exists()]
        if not pending:
            continue
        with server() as predict:
            for row in pending:
                name = row["id"] + ".json"
                raw = (BASE/"private/originals"/(row["id"]+".png")).read_bytes()
                if sha(raw) != row["sha256"]:
                    raise ValueError("Image changed")
                start = monotonic()
                try:
                    prediction = predict_page(predict,raw)
                except (ValueError, KeyError, TypeError, IndexError):
                    prediction = {}
                save(OUT/name, {"sha256":row["sha256"],"seconds":{"extract":round(monotonic()-start,3)},
                                "extract":prediction})
        report(rows[:i+12])
    report(rows)


if __name__ == "__main__":
    run()
