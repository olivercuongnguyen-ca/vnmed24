"""Fail-closed synthetic image review. No network client or cloud adapter."""
import argparse
import io
import re
import secrets
import unicodedata
from datetime import datetime, timezone

import tesserocr
import zxingcpp
from PIL import Image, ImageDraw

from .common import LOCAL, read, save, sha
from .synthetic import BASE, PRIVATE
from .infer import RESULTS, VERSION


def overlap(a,b):
    return a[0]<b[2] and b[0]<a[2] and a[1]<b[3] and b[1]<a[3]


def contains(a,b):
    return a[0]<=b[0] and a[1]<=b[1] and a[2]>=b[2] and a[3]>=b[3]


def pixels(box,size):
    if not isinstance(box,list) or len(box)!=4 or any(type(x)!=int for x in box):
        raise ValueError("Bad box")
    x,y,r,b=box
    if not (0<=x<r<=1000 and 0<=y<b<=1000):
        raise ValueError("Out of bounds")
    w,h=size
    return [x*w//1000,y*h//1000,(r*w+999)//1000,(b*h+999)//1000]


def redact(raw, prediction):
    if not isinstance(prediction,dict) or prediction.get("uncertain") is not False:
        raise ValueError("Uncertain")
    regions=prediction["medication_regions"]
    if not isinstance(regions,list) or len(regions)!=1 or not isinstance(prediction["mask_regions"],list):
        raise ValueError("Expected a single contiguous table")
    image=Image.open(io.BytesIO(raw)).convert("RGB")
    table=regions[0]
    crop=pixels(table["bbox"] if isinstance(table,dict) else table,image.size)
    masks=[]
    for item in prediction["mask_regions"]:
        if not isinstance(item.get("type"),str) or not item["type"].strip():
            raise ValueError("No type")
        x,y,r,b=pixels(item["bbox"],image.size)
        region=[max(0,x-3),max(0,y-3),min(image.width,r+3),min(image.height,b+3)]
        masks.append(region)
        ImageDraw.Draw(image).rectangle([region[0],region[1],region[2]-1,region[3]-1],fill="black")
    tile=image.crop(crop)
    clean=Image.new("RGB",tile.size)
    clean.paste(tile)
    return clean,crop,masks


def inspect_ocr(tile):
    issues=[]
    if zxingcpp.read_barcodes(tile):
        issues.append("CODE_REMAINS")
    with tesserocr.PyTessBaseAPI(path=str(LOCAL),lang="vie",psm=tesserocr.PSM.SPARSE_TEXT) as ocr:
        ocr.SetImage(tile)
        text=ocr.GetUTF8Text()
    text=unicodedata.normalize("NFD",text.lower().replace("đ","d")).encode("ascii","ignore").decode()
    if not text.strip():
        issues.append("OCR_EMPTY")
    if re.search(r"ho\s*ten|nguoi mau|tuoi\s*:|ma ho so|test[- ]?\d|chan doan|dia chi|"
                 r"dien thoai|bs mo phong|benh nhan|bhyt|\d{8,}",text):
        issues.append("OCR_SENSITIVE")
    return issues


def audit(raw, prediction, truth):
    """Score geometry against synthetic labels separately from detector output."""
    tile,crop,masks=redact(raw,prediction)
    if (truth["width"],truth["height"])!=Image.open(io.BytesIO(raw)).size:
        raise ValueError("Image size mismatch")
    leaks=[]
    for item in truth["mask_regions"]:
        b=item["bbox"]
        if overlap(b,crop):
            part=[max(b[0],crop[0]),max(b[1],crop[1]),min(b[2],crop[2]),min(b[3],crop[3])]
            if not any(contains(m,part) for m in masks):
                leaks.append(item["type"])
    intact=sum(all(contains(crop,b) and not any(overlap(m,b) for m in masks)
                   for b in line.values()) for line in truth["fields"])
    try:
        errors=inspect_ocr(tile)
    except Exception:
        errors=["OCR_OR_CODE_SCAN_FAILED"]
    if leaks:
        errors.append("SENSITIVE_OVERLAP")
    if intact!=len(truth["fields"]):
        errors.append("MEDICATION_LOSS")
    return tile,dict(crop=crop,masks=masks,uncovered=leaks,intact=intact,reasons=errors)


def check(row,prediction):
    key=row["id"]
    raw=(PRIVATE/"originals"/(key+".png")).read_bytes()
    result=dict(decision="BLOCK",cloud_allowed=False,approved_sha256=None,sha256=sha(raw),
                version=VERSION,reasons=[],intact=0)
    try:
        if (sha(raw)!=row["sha256"] or prediction["sha256"]!=row["sha256"]
                or prediction["version"]!=VERSION):
            raise ValueError("Digest mismatch")
        truth=read(PRIVATE/"regions"/(key+".json"))
        tile,metrics=audit(raw,prediction["locate"],truth)
        result.update(metrics)
        if read(PRIVATE/"decisions"/(key+".json"))["decision"]!="ALLOW":
            result["reasons"].append("MANDATORY_BLOCK")
        if not result["reasons"]:
            path=RESULTS/"review"/(key+".png")
            path.parent.mkdir(parents=True,exist_ok=True)
            tile.save(path)
            candidate=sha(path.read_bytes())
            result.update(decision="PENDING",candidate_sha256=candidate)
            approved=RESULTS/"approvals"/(key+".json")
            if approved.exists():
                prior=read(approved)
                if prior["approved_sha256"]==candidate and prior["sha256"]==sha(raw) and prior["version"]==VERSION:
                    result.update(prior)
    except (KeyError, TypeError, ValueError, AttributeError, OSError):
        result.update(decision="BLOCK",reasons=["INVALID_OR_MISSING_LOCATOR"])
    save(RESULTS/"decisions"/(key+".json"),result)
    return result


def key_path(key):
    if not re.fullmatch(r"SYN-\d{3}-p[12]",key):
        raise ValueError("Only synthetic IDs accepted")
    return RESULTS/"decisions"/(key+".json")


def approve(key,reviewer,digest):
    path=key_path(key)
    gate=read(path)
    if gate["decision"]!="PENDING" or gate["reasons"] or not reviewer.strip() or gate["version"]!=VERSION:
        raise ValueError("Not ready for review")
    data=(RESULTS/"review"/(key+".png")).read_bytes()
    if not sha(data)==digest==gate["candidate_sha256"] or sha((PRIVATE/"originals"/(key+".png")).read_bytes())!=gate["sha256"]:
        raise ValueError("Re-review required")
    filename=secrets.token_hex(16)+".png"
    (BASE/"approved").mkdir(exist_ok=True)
    (BASE/"approved"/filename).write_bytes(data)
    gate.update(decision="ALLOW",approved_sha256=digest,approved_file=filename,
                reviewer=reviewer,reviewed_at=datetime.now(timezone.utc).isoformat())
    save(RESULTS/"approvals"/(key+".json"),gate)
    save(path,gate)


def mock_api(key):
    gate=read(key_path(key))
    if (gate["decision"]!="ALLOW" or gate["reasons"] or gate["version"]!=VERSION
            or gate!=read(RESULTS/"approvals"/(key+".json"))
            or not re.fullmatch(r"[a-f0-9]{32}\.png",gate["approved_file"])
            or sha((PRIVATE/"originals"/(key+".png")).read_bytes())!=gate["sha256"]):
        raise ValueError("BLOCK")
    if sha((BASE/"approved"/gate["approved_file"]).read_bytes())!=gate["approved_sha256"]:
        raise ValueError("BLOCK")
    return {"mock":True,"medications":[],"requires_pharmacist_review":True,"cloud_allowed":False}


if __name__=="__main__":
    parser=argparse.ArgumentParser()
    parser.add_argument("key")
    parser.add_argument("--reviewer")
    parser.add_argument("--approve-sha256")
    args=parser.parse_args()
    if args.approve_sha256:
        approve(args.key,args.reviewer or "",args.approve_sha256)
    print(mock_api(args.key))
