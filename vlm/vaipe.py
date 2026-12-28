"""Process only the authorized prescription subset. Never copy free-form patient fields."""
import io
import json
import re
import zipfile
from collections import Counter, defaultdict
from pathlib import PurePosixPath
from PIL import Image
from .common import ROOT, DATA, drug, manifest, save, sha

BASE = DATA / "vaipe"


def normalize(items, width, height):
    reasons = set()
    boxes = []
    for item in items:
        x,y,r,b = item["box"]
        if not (0 <= x < r <= width and 0 <= y < b <= height):
            raise ValueError("Invalid source box")
        boxes.append(dict(id=item["id"], bbox=item["box"], type=item["label"]))
    names = [i for i in items if i["label"] == "drugname"]
    quantities = [i for i in items if i["label"] == "quantity"]
    if not names or len(names) != len(quantities):
        reasons.add("COUNT_MISMATCH")
    def center(i):
        return (i["box"][1] + i["box"][3]) / 2

    groups = defaultdict(list)
    for item in items:
        if item["label"] == "quantity" and names:
            ranks = sorted(names, key=lambda n: abs(center(n)-center(item)))
            match = ranks[0]
            if len(ranks)>1 and abs(center(ranks[1])-center(item))-abs(center(match)-center(item)) < 5:
                reasons.add("AMBIGUOUS")
            if max(match["box"][1],item["box"][1]) >= min(match["box"][3],item["box"][3]):
                reasons.add("OFFSET")
            groups[match["id"]].append(item)
    usage = defaultdict(list)
    last = None
    for item in items:
        if item["label"] == "drugname":
            last = item["id"]
        elif item["label"] == "usage":
            usage[last].append(item)
        elif item["label"] == "quantity" and item not in groups[last]:
            reasons.add("ORDER_CONFLICT")
    if usage[None]:
        reasons.add("ORPHAN_USAGE")
    lines, refs = [], []
    for pos, n in enumerate(sorted(names,key=center), 1):
        candidates = groups[n["id"]]
        q = re.fullmatch(r"\s*SL:\s*(\d+)\s+(\S+)\s*", candidates[0]["text"], re.I) if len(candidates)==1 else None
        if not q:
            reasons.add("CHECK_QUANTITY")
        uses = usage[n["id"]]
        if not uses:
            reasons.add("CHECK_USAGE")
        raw = re.sub(r"^\s*\d+[.)]\s*", "", n["text"]).strip()
        tail = re.search(r"(?i)(\d+(?:[.,]\d+)?\s*(?:mcg|mg|g|ml|IU|%))$", raw)
        if not tail or "+" in raw:
            tail = None
            reasons.add("CHECK_STRENGTH")
        name = raw[:tail.start()].strip() if tail else raw
        if tail and re.search(r"\d", name):
            reasons.add("CHECK_NAME")
        lines.append(drug(pos, drug_name=name or None, strength=tail[1] if tail else None,
                          quantity=int(q[1]) if q else None, unit=q[2] if q else None,
                          instructions=" ".join(u["text"] for u in uses) or None))
        refs.append(dict(name_id=n["id"], quantity_ids=[c["id"] for c in candidates],
                         usage_ids=[u["id"] for u in uses], mapping=n["mapping"], raw_name=n["text"]))
    return dict(medications=lines, refs=refs, regions=boxes, reasons=sorted(reasons),
                review_required=True, cloud_allowed=False)


def convert():
    records, seen, counts = [], {}, Counter()
    with zipfile.ZipFile(ROOT / "dataset/VLM/vaipi.zip") as z:
        for part in ("train","test"):
            prefix = f"public_{part}/prescription/"
            for path in sorted(z.namelist()):
                if not path.startswith(prefix+"image/") or not path.endswith(".png"):
                    continue
                key = PurePosixPath(path).stem
                if not re.fullmatch(r"VAIPE_P_(TRAIN|TEST)_\d+",key):
                    raise ValueError("Invalid image id")
                data = z.read(path)
                h = sha(data)
                with Image.open(io.BytesIO(data)) as im:
                    w, height = im.size
                    im.verify()
                row = dict(id=key, source=path, sha256=h, split=part, cloud_allowed=False)
                if h in seen:
                    row.update(split="excluded", duplicate_of=seen[h])
                else:
                    seen[h] = key
                counts[row["split"]] += 1
                if part == "train":
                    items = json.loads(z.read(prefix+"label/"+key+".json"))
                    obj = normalize(items,w,height)
                    obj.update(width=w,height=height)
                    counts.update(obj["reasons"])
                    counts["lines"] += len(obj["medications"])
                    save(BASE/"private"/"normalized"/(key+".json"),obj)
                    row["review"] = obj["reasons"]
                records.append(row)
    if len(records)!=1345 or counts["lines"]!=2844:
        raise ValueError("Unexpected VAIPE release")
    manifest(BASE, records)
    save(BASE/"quality.json",counts)
    print(dict(counts))


if __name__ == "__main__":
    convert()
