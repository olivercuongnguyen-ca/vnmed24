"""Versioned pharmacist review. Only the original owner can add an image."""
import json
import os
from io import BytesIO
from pathlib import Path
from uuid import uuid4

from fastapi import APIRouter, BackgroundTasks, Depends, HTTPException, Request
from fastapi.responses import FileResponse
from fastapi.concurrency import run_in_threadpool
from PIL import Image
from pydantic import BaseModel, ConfigDict, Field
from sqlalchemy import text

from app.api.auth import get_current_user, pharmacist
from app.api.internal_extraction import get_extraction_service
from app.core.db import engine
from app.extraction.schemas import ExtractionRequest
from app.demo.rx_match import match_line, separate, form_rank, FormRank
from app.demo.dav_terms import SYNONYMS, split_package
from app.dav import fold

router = APIRouter(prefix="/api/v1/prescriptions")
storage = Path(os.getenv("IMAGE_DIR","/storage/prescriptions"))


class Version(BaseModel):
    model_config = ConfigDict(extra="forbid")
    revision: int = Field(gt=0)
    edit_version: int = Field(ge=0)


class Line(BaseModel):
    model_config = ConfigDict(extra="forbid",str_strip_whitespace=True)
    drug_name: str = Field(min_length=1,max_length=255)
    strength: str = Field(default="",max_length=255)
    form: str = Field(default="",max_length=255)
    route: str = Field(default="",max_length=100)
    package_count: str = Field(default="",max_length=32)
    instructions: str = Field(default="",max_length=500)
    sku: str | None = Field(None,pattern=r"^SKU-[a-fA-F0-9]{20}$")


class Draft(Version):
    lines: list[Line] = Field(min_length=1,max_length=30)


class Reason(Version):
    reason: str = Field(min_length=1,max_length=500,pattern=r"\S")


def current(db, pid, user, version=None, state="REVIEW"):
    row = db.execute(text("""
        SELECT p.id,p.owner_id,p.state,p.revision,p.created_at,i.id image_id,i.object_key,
               i.edit_version,i.draft,i.original_result
        FROM prescriptions p JOIN prescription_images i ON i.prescription_id=p.id AND i.revision=p.revision
        WHERE p.id=:pid
    """ + (" FOR UPDATE OF p,i" if version else "")),dict(pid=pid)).mappings().first()
    if not row:
        raise HTTPException(404,"Không tìm thấy đơn.")
    if user["role"]=="BUYER" and row.owner_id!=user["id"]:
        raise HTTPException(403,"Không có quyền xem đơn.")
    if version and (row.state!=state or row.revision!=version.revision or row.edit_version!=version.edit_version):
        raise HTTPException(409,"Đơn đã thay đổi. Mở lại để kiểm tra phiên bản mới.")
    return row


def process(pid,image_id,key):
    result = get_extraction_service().parse(ExtractionRequest(request_id=uuid4(),prescription_id=pid,image_reference=key))
    lines=[dict(drug_name=m.drug_name or "",strength=m.strength or "",form=m.dosage_form or "",
                route=m.route or "",package_count=f"{m.quantity} {m.unit}" if m.quantity and m.unit else "",
                instructions=m.instructions or "") for m in result.data.medications]
    with engine.begin() as db:
        changed=db.scalar(text("""UPDATE prescriptions SET state='REVIEW' WHERE id=:pid AND state='READING'
            AND revision=(SELECT revision FROM prescription_images WHERE id=:i) RETURNING id"""),dict(pid=pid,i=image_id))
        if changed:
            db.execute(text("""UPDATE prescription_images SET draft=CAST(:lines AS jsonb),
                       original_result=CAST(:result AS jsonb) WHERE id=:i"""),
                       dict(lines=json.dumps(lines),result=result.model_dump_json(),i=image_id))


def save_image(raw,user,pid,version):
    try:
        with Image.open(BytesIO(raw),formats=["PNG","JPEG"]) as im:
            if im.width*im.height>20000000 or getattr(im,"n_frames",1)!=1:
                raise ValueError()
            ext=".png" if im.format=="PNG" else ".jpg"
            im.load()
    except (ValueError,OSError,Image.DecompressionBombError):
        raise HTTPException(422,"Ảnh không hợp lệ hoặc quá lớn.") from None
    key=uuid4().hex+ext
    with (storage/key).open("xb") as f:
        f.write(raw)
    try:
        with engine.begin() as db:
            if pid is None:
                pid=db.scalar(text("INSERT INTO prescriptions(owner_id) VALUES(:u) RETURNING id"),dict(u=user["id"]))
                rev=1
            else:
                rev=current(db,pid,user,version,"NEEDS_INFO").revision+1
                db.execute(text("UPDATE prescriptions SET revision=:v,state='READING' WHERE id=:p"),dict(v=rev,p=pid))
            image_id=db.scalar(text("""INSERT INTO prescription_images(prescription_id,revision,object_key)
                VALUES(:p,:v,:k) RETURNING id"""),dict(p=pid,v=rev,k=key))
        return pid,rev,image_id,key
    except Exception:
        (storage/key).unlink(missing_ok=True)
        raise


async def upload(request,tasks,user,pid=None,version=None):
    if user["role"]!="BUYER":
        raise HTTPException(403,"Chỉ khách hàng gửi ảnh.")
    if request.headers.get("content-type") not in ("image/png","image/jpeg"):
        raise HTTPException(415,"Chọn JPEG hoặc PNG.")
    raw=bytearray()
    async for chunk in request.stream():
        raw.extend(chunk)
        if len(raw)>10000000:
            raise HTTPException(413,"Ảnh tối đa 10 MB.")
    pid,rev,image_id,key=await run_in_threadpool(save_image,raw,user,pid,version)
    tasks.add_task(process,pid,image_id,key)
    return dict(id=pid,revision=rev,state="READING")


@router.post("",status_code=202)
async def submit(request: Request,tasks: BackgroundTasks,user=Depends(get_current_user)):
    return await upload(request,tasks,user)


@router.post("/{pid}/attachments",status_code=202)
async def attach(pid:int,request: Request,tasks: BackgroundTasks,version:Version=Depends(),user=Depends(get_current_user)):
    return await upload(request,tasks,user,pid,version)


@router.get("")
def listing(user=Depends(get_current_user)):
    with engine.connect() as db:
        return db.execute(text("""SELECT id,state,revision,created_at FROM prescriptions
            WHERE owner_id=:uid OR :staff ORDER BY id DESC LIMIT 100"""),
            dict(uid=user["id"],staff=user["role"]=="PHARMACIST")).mappings().all()


@router.get("/{pid}")
def detail(pid:int,user=Depends(get_current_user)):
    with engine.connect() as db:
        r=current(db,pid,user)
        data={k:r[k] for k in ("id","state","revision","edit_version","created_at")}
        data["reason"]=db.scalar(text("SELECT reason FROM prescription_reviews WHERE image_id=:i"),dict(i=r.image_id))
        if r.state=="APPROVED":
            data["lines"]=db.scalars(text("SELECT approved FROM prescription_items WHERE image_id=:i ORDER BY position"),dict(i=r.image_id)).all()
        if user["role"]=="PHARMACIST":
            data.update(draft=r.draft,original=r.original_result)
            data["history"]=db.execute(text("""SELECT i.revision,e.version,e.actor_id,e.snapshot,e.edited_at
                FROM draft_edits e JOIN prescription_images i ON i.id=e.image_id
                WHERE i.prescription_id=:p ORDER BY i.revision,e.version"""),dict(p=pid)).mappings().all()
        return data


@router.get("/{pid}/image")
def image(pid:int,revision:int,user=Depends(get_current_user)):
    with engine.connect() as db:
        r=current(db,pid,user)
    if revision!=r.revision:
        raise HTTPException(409,"Ảnh đã thay đổi.")
    return FileResponse(storage/r.object_key,headers={"Cache-Control":"no-store"})


@router.post("/{pid}/manual")
def manual(pid:int,v:Version,user=Depends(pharmacist)):
    with engine.begin() as db:
        current(db,pid,user,v,"READING")
        db.execute(text("UPDATE prescriptions SET state='REVIEW' WHERE id=:p"),dict(p=pid))
    return {"state":"REVIEW"}


def matches(lines):
    # Pull only candidate rows across the pooler. The same strict matcher as 8044
    # still decides which of these candidates can actually be chosen.
    terms=set()
    for line in lines:
        key=fold(separate(split_package(line.drug_name)[0],line.strength)[0])
        terms.add(key)
        if key in SYNONYMS:
            terms.update(k for k,v in SYNONYMS.items() if v==SYNONYMS[key])
        elif len(key)>=5:
            terms.add(key[:4])
    with engine.connect() as db:
        rows=db.execute(text("""SELECT m.id,m.code,m.name,m.ingredient,m.strength,m.form,m.registration,
            m.manufacturer,p.sku_code sku,p.unit,p.pack packaging,p.wholesale,p.declared_at,p.external_id source_id
            FROM dav_catalog m JOIN dav_packages p ON p.medicine_id=m.id
            WHERE EXISTS (SELECT FROM unnest(CAST(:terms AS text[])) t(k)
              WHERE strpos(m.search_key,t.k)>0 OR strpos(lower(m.name),t.k)>0 OR strpos(m.ingredient_key,t.k)>0)
            OR p.sku_code=ANY(CAST(:skus AS text[])) ORDER BY p.sku_code"""),
            dict(terms=list(terms-{""}),skus=[l.sku for l in lines if l.sku])).mappings().all()
    return [match_line(rows,line) for line in lines]


@router.post("/{pid}/check")
def check(pid:int,data:Draft,user=Depends(pharmacist)):
    with engine.begin() as db:
        current(db,pid,user,data)
    return matches(data.lines)


@router.patch("/{pid}/draft")
def edit(pid:int,data:Draft,user=Depends(pharmacist)):
    with engine.begin() as db:
        r=current(db,pid,user,data)
        params=dict(i=r.image_id,v=r.edit_version+1,u=user["id"],lines=json.dumps([x.model_dump() for x in data.lines]))
        db.execute(text("UPDATE prescription_images SET draft=CAST(:lines AS jsonb),edit_version=:v WHERE id=:i"),params)
        db.execute(text("INSERT INTO draft_edits(image_id,version,actor_id,snapshot) VALUES(:i,:v,:u,CAST(:lines AS jsonb))"),params)
    return {"edit_version":params["v"]}


def decision(pid,v,user,state):
    with engine.begin() as db:
        r=current(db,pid,user,v)
        if state=="APPROVED":
            if not r.draft:
                raise HTTPException(422,"Lưu bản nháp trước khi duyệt.")
            for pos,item in enumerate(r.draft,1):
                line=Line(**item)
                med=db.execute(text("""SELECT m.id,m.name,m.strength,m.form,p.unit,p.pack packaging FROM dav_catalog m
                    JOIN dav_packages p ON p.medicine_id=m.id WHERE p.sku_code=:sku"""),
                    dict(sku=line.sku)).mappings().first()
                if not med or (med.name,med.strength,med.form)!=(line.drug_name,line.strength,line.form):
                    raise HTTPException(422,f"Dòng {pos} cần chọn đúng quy cách DAV và lưu lại.")
                rest,count,unit=split_package(line.package_count)
                if rest or count==0 or (unit and fold(unit)!=fold(med.unit)) or (line.route and form_rank(fold(line.route), med)>=FormRank.COMPARE):
                    raise HTTPException(422,f"Kiểm tra đường dùng và số lượng dòng {pos}.")
                original=(r.original_result or {}).get("data",{}).get("medications",[])
                db.execute(text("""INSERT INTO prescription_items(image_id,position,medicine_id,extraction,approved)
                    VALUES(:i,:pos,:m,CAST(:raw AS jsonb),CAST(:item AS jsonb))"""),
                    dict(i=r.image_id,pos=pos,m=med.id,raw=json.dumps(original[pos-1] if pos<=len(original) else {}),
                         item=json.dumps(item)))
        db.execute(text("""INSERT INTO prescription_reviews(image_id,reviewer_id,decision,reason,changes)
            VALUES(:i,:u,:state,:reason,CAST(:changes AS jsonb))"""),
            dict(i=r.image_id,u=user["id"],state=state,reason=getattr(v,"reason",None),changes=json.dumps(r.draft)))
        db.execute(text("UPDATE prescriptions SET state=:s WHERE id=:p"),dict(s=state,p=pid))
    return {"state":state}


@router.post("/{pid}/approve")
def approve(pid:int,data:Version,user=Depends(pharmacist)):
    return decision(pid,data,user,"APPROVED")


@router.post("/{pid}/reject")
def reject(pid:int,data:Reason,user=Depends(pharmacist)):
    return decision(pid,data,user,"REJECTED")


@router.post("/{pid}/request-info")
def request_info(pid:int,data:Reason,user=Depends(pharmacist)):
    return decision(pid,data,user,"NEEDS_INFO")

