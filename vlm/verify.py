"""Structural preflight, independent of model predictions."""
from collections import Counter
import io
from PIL import Image

from .common import entries, read, save, sha, review_digest
from .evaluate import Prescription
from .synthetic import BASE, PRIVATE
from .infer import VERSION


def verify():
    samples=entries(BASE)
    ids=set()
    hashes=set()
    splits={"development":set(),"evaluation":set()}
    counter=Counter()
    units=Counter()
    for row in samples:
        stem=row["id"]
        name=stem+".json"
        raw=(PRIVATE/"originals"/(stem+".png")).read_bytes()
        if stem in ids or sha(raw)!=row["sha256"] or sha(raw) in hashes or row["cloud_allowed"] is not False:
            raise ValueError(stem)
        ids.add(stem)
        hashes.add(sha(raw))
        splits[row["split"]].add(row["document"])
        labels=read(PRIVATE/"regions"/name)
        with Image.open(io.BytesIO(raw)) as image:
            w,h=image.size
            image.verify()
        if (w,h)!=(labels["width"],labels["height"]) or labels["page"]!=row["page"]:
            raise ValueError("Size/page mismatch")
        boxes=[m["bbox"] for m in labels["mask_regions"]]+labels["medication_regions"]
        boxes.extend(b for line in labels["fields"] for b in line.values())
        if not all(0<=x<r<=w and 0<=y<b<=h for x,y,r,b in boxes):
            raise ValueError(f"Outside image: {stem}")
        meds=Prescription.model_validate(read(PRIVATE/"expected"/name)).medications
        if len(meds)!=len(labels["fields"]):
            raise ValueError("Line count mismatch")
        counter["lines"]+=len(meds)
        counter["missing_quantity"]+=sum(m.quantity is None for m in meds)
        counter["mandatory_block"]+=read(PRIVATE/"decisions"/name)["decision"]=="BLOCK"
        units.update(m.unit for m in meds if m.unit)
    if len(ids)!=220 or any(len(s)!=100 for s in splits.values()) or set.intersection(*splits.values()):
        raise ValueError("Unexpected split")
    output=dict(pages=len(ids),documents=200,**counter,units=units,version=VERSION,
                review_digest=review_digest(BASE,VERSION))
    save(BASE/"quality.json",output)
    return output


if __name__=="__main__":
    print(verify())
