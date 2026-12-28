import hashlib
import json
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
DATA = ROOT / "dataset/vlm_benchmark"
LOCAL = ROOT / ".local/vlm"
FIELDS = ("drug_name", "strength", "quantity", "unit", "instructions", "form")
OPTIONAL = ("active_ingredient", "dose_per_use", "dose_unit", "frequency_per_day", "duration_days")


def drug(line, **values):
    return dict(line=line, **{key: values.get(key) for key in FIELDS + OPTIONAL}, unreadable_fields=[])


def sha(data):
    return hashlib.sha256(data).hexdigest()


def read(path):
    return json.loads(path.read_text(encoding="utf8"))


def save(path, obj):
    path.parent.mkdir(parents=True, exist_ok=True)
    temp = path.with_suffix(path.suffix + ".tmp")
    temp.write_text(json.dumps(obj, ensure_ascii=False, indent=2), encoding="utf8")
    temp.replace(path)


def manifest(root, entries):
    (root / "manifest.jsonl").write_text("".join(json.dumps(e, ensure_ascii=False) + "\n"
                                               for e in entries), encoding="utf8")


def entries(root):
    return [json.loads(s) for s in (root / "manifest.jsonl").read_text(encoding="utf8").splitlines()]


def review_digest(base,version):
    data=[version,sha((base/"manifest.jsonl").read_bytes())]
    for row in entries(base):
        if row["split"]=="evaluation":
            data.extend([row["id"],row["sha256"]])
            for key in ["regions","expected","decisions"]:
                data.append(sha((base/"private"/key/(row["id"]+".json")).read_bytes()))
    return sha("|".join(data).encode())
