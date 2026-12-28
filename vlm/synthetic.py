"""Deterministic, offline synthetic forms. Read only the mock product catalog."""
import io
import json
import math
import random
import subprocess

import qrcode
from PIL import Image, ImageDraw, ImageFilter, ImageFont
from .common import DATA, ROOT, drug, manifest, save, sha

BASE = DATA / "synthetic"
PRIVATE = BASE / "private"
GROUPS = ["clear"]*25 + ["many"]*15 + ["pages"]*10 + ["skew"]*15 + ["units"]*10 + ["missing"]*10 + ["sensitive"]*10 + ["block"]*5


def products():
    sql = """SELECT json_agg(t ORDER BY sku_code) FROM (
      SELECT sku_code,name,strength,form,sale_unit FROM medicine_skus s
      JOIN medicines m ON s.medicine_id=m.id WHERE is_sellable
      AND length(name)<=31 AND length(strength)<=20 AND length(form)<=28
      AND current_database()='vnmed24_mock') t"""
    data = subprocess.check_output(["docker","compose","-f","compose.mock.yaml","exec","-T",
        "mock-db","psql","-XAt","-U","vnmed24","-d","vnmed24_mock","-c",sql], cwd=ROOT)
    rows = json.loads(data)
    if not rows or len(rows)<50:
        raise ValueError("Mock catalog missing")
    return rows


def rotated(box, angle, size):
    width, height = size
    a = math.radians(-angle)
    coords = [(width/2+(x-width/2)*math.cos(a)-(y-height/2)*math.sin(a),
               height/2+(x-width/2)*math.sin(a)+(y-height/2)*math.cos(a))
              for x in box[::2] for y in box[1::2]]
    xs, ys = zip(*coords)
    return [math.floor(min(xs)),math.floor(min(ys)),math.ceil(max(xs)),math.ceil(max(ys))]


def render(rows, i, page, group):
    rng = random.Random(i*100+page)
    alt = i>=100
    family = ("times" if i%2 else "tahoma") if alt else ("arial" if i%2 else "calibri")
    width = 1050
    height = 520 + 124*len(rows)
    image = Image.new("RGB",(width,height),"white")
    pen = ImageDraw.Draw(image)
    sensitive, fields, meds = [], [], []
    person = f"NGƯỜI MẪU {i:04}"
    region_y = 278 if alt else 248
    bottom = region_y + 55 + 124*len(rows)

    def write(x,y,txt,size=26,limit=905,kind=None,bold=False):
        suffix = ("b" if family=="calibri" else "bd") if bold else ""
        while size>=13:
            font = ImageFont.truetype(f"C:/Windows/Fonts/{family}{suffix}.ttf",size)
            if pen.textlength(txt,font=font)<=limit:
                break
            size -= 1
        else:
            raise ValueError("Text too long")
        pen.text((x,y),txt,fill="#162036",font=font)
        box = list(pen.textbbox((x,y),txt,font=font))
        if kind:
            sensitive.append(dict(type=kind,bbox=box))
        return box

    write(60,22,"ĐƠN THUỐC MẪU  •  KHÔNG DÙNG ĐIỀU TRỊ",30,bold=True)
    write(60,76,"Họ tên: "+person,kind="patient_name")
    write(580,76,"Tuổi: 35",kind="age")
    write(60,123,f"Mã hồ sơ: TEST-{i:04}",kind="patient_id")
    write(60,166,f"Địa chỉ: Phố Giả Lập {i:04}",kind="address")
    write(530,166,"Chẩn đoán: Mẫu thử",kind="diagnosis")
    if group=="sensitive":
        write(60,205,"Điện thoại: 0000000000",kind="phone")
    qr = qrcode.make(f"TEST-{i:04}").convert("RGB").resize((116,116), Image.Resampling.NEAREST)
    x,y = (790,region_y+50) if group=="block" else (870,60)
    pen.rectangle((45,region_y,1005,bottom),outline="#627285",width=2)
    write(64,region_y+8,"STT    TÊN THUỐC / HÀM LƯỢNG" if not alt else "DANH MỤC THUỐC",24,bold=True)
    write(798,region_y+8,"SỐ LƯỢNG",23,bold=True)
    for j,p in enumerate(rows,1):
        top = region_y+50+(j-1)*124
        pen.line((45,top,1005,top),fill="#627285")
        missing = group=="missing" and j==1
        quantity = None if missing else rng.randint(1,20)
        unit = None if missing else p["sale_unit"]
        instruction = rng.choice(["Theo hướng dẫn trên mẫu","Đọc hướng dẫn kèm theo","Chỉ dùng cho mô phỏng"])
        meds.append(drug(j,drug_name=p["name"],strength=p["strength"],form=p["form"],
                         quantity=quantity,unit=unit,instructions=instruction))
        boxes = {"drug_name":write(64,top+6,f"{j}. {p['name']}",29,460,bold=True),
                 "strength":write(535,top+6,p["strength"],25,235),
                 "form":write(74,top+47,p["form"],22,580),
                 "instructions":write(74,top+79,"Cách dùng: "+instruction,23)}
        if not missing:
            boxes["quantity_unit"]=write(800,top+6,f"{quantity} {unit}",26,191,bold=True)
        fields.append(boxes)
    write(62,bottom+26,f"Trang {page} / {2 if group=='pages' else 1}",21)
    write(610,bottom+26,"BS MÔ PHỎNG",24,kind="doctor_name")
    if group=="sensitive":
        write(62,bottom+60,person,22,kind="patient_name")
    image.paste(qr,(x,y))
    sensitive.append(dict(type="qr",bbox=[x,y,x+116,y+116]))
    region = [45,region_y,1006,bottom+1]
    if group=="skew":
        angle = rng.choice([-3,-2,2,3])
        image = image.rotate(angle,resample=Image.Resampling.BICUBIC,fillcolor="white")
        image = image.filter(ImageFilter.GaussianBlur(0.85))
        for item in sensitive:
            item["bbox"]=rotated(item["bbox"],angle,image.size)
        fields=[{k:rotated(v,angle,image.size) for k,v in f.items()} for f in fields]
        region=rotated(region,angle,image.size)
    buf=io.BytesIO()
    image.save(buf,format="PNG")
    return buf.getvalue(),dict(version=1,page=page,width=width,height=height,mask_regions=sensitive,
        medication_regions=[region],fields=fields,uncertain=False),dict(medications=meds)


def generate():
    catalog = products()
    rng = random.Random(42)
    examples = {p["sale_unit"]:p for p in catalog}
    records = []
    for i in range(200):
        group=GROUPS[i%100]
        for page in range(1,3 if group=="pages" else 2):
            key=f"SYN-{i:03}-p{page}"
            rows=rng.sample(catalog,5 if group=="many" else 2)
            if group=="units":
                rows[0]=examples[sorted(examples)[i%len(examples)]]
            raw,regions,expected=render(rows,i,page,group)
            path=PRIVATE/"originals"/(key+".png")
            path.parent.mkdir(parents=True,exist_ok=True)
            path.write_bytes(raw)
            save(PRIVATE/"expected"/(key+".json"),expected)
            save(PRIVATE/"regions"/(key+".json"),regions)
            save(PRIVATE/"decisions"/(key+".json"),dict(decision="BLOCK" if group=="block" else "ALLOW"))
            records.append(dict(id=key,document=i,page=page,scenario=group,sha256=sha(raw),
                split="development" if i<100 else "evaluation",cloud_allowed=False))
    if len(set(r["sha256"] for r in records))!=220:
        raise ValueError("Duplicate synthetic pages")
    manifest(BASE,records)
    print(f"200 documents, {len(records)} pages, {len(examples)} sale units available")


if __name__=="__main__":
    generate()
