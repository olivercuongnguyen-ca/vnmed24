"""Pharmacist-only local document review. Raw OCR never enters the answer view."""
from datetime import datetime, timezone
from io import BytesIO
from threading import Lock
from uuid import uuid4

from fastapi import APIRouter, Depends, HTTPException, Query, Response
from pydantic import BaseModel, ConfigDict, Field, StrictBool
from sqlalchemy import text

from app.api.deps import require_role
from app.core.db import engine
from app.dav import fold
from app.monographs import TOPICS, normalize
from app.repositories import knowledge_repo as repo
from app.services.ai import rag

staff = require_role("PHARMACIST")
router = APIRouter(prefix="/knowledge", tags=["knowledge"], dependencies=[Depends(staff)])
pdf_lock = Lock()


class Publication(BaseModel):
    model_config = ConfigDict(extra="forbid", str_strip_whitespace=True)
    ingredient: str = Field(min_length=2,max_length=100)
    names: list[str] = Field(default_factory=list,max_length=8)
    content: str = Field(min_length=10,max_length=1500)
    topic: str
    verified: StrictBool
    monograph: str | None = None
    section: str | None = None


@router.get("")
def list_drafts(q: str = Query("",max_length=100), page:int=Query(1,ge=1,le=10000)):
    with engine.connect() as db:
        return db.execute(text("""
            SELECT id,source_name,version,page_ref,heading,count(*) OVER() AS total
            FROM rag.drafts WHERE strpos(search_key,:q)>0 OR strpos(lower(page_ref),lower(:raw))>0
            ORDER BY (strpos(lower(heading),lower(:raw))>0) DESC,id LIMIT 12 OFFSET :offset
        """),dict(q=fold(q),raw=q,offset=(page-1)*12)).mappings().all()


@router.get("/published")
def published():
    with engine.connect() as db:
        return db.execute(text("""
            SELECT document_id,document_title,section_title,page_ref,content
            FROM rag.active ORDER BY document_id DESC
        """)).mappings().all()


@router.delete("/published/{doc}")
def withdraw(doc:int, user=Depends(staff)):
    with engine.begin() as db:
        changed=db.scalar(text("""
            UPDATE rag.publications SET withdrawn_by=:uid
            WHERE document_id=:id AND withdrawn_by IS NULL RETURNING document_id
        """),dict(uid=user.id,id=doc))
        if changed is None:
            raise HTTPException(404,"Không có nguồn đang hoạt động.")
        db.execute(text("UPDATE knowledge_documents SET withdrawn_at=now() WHERE id=:id"),dict(id=doc))
    return {"withdrawn": True}


@router.get("/monographs")
def monographs(q: str = Query("",max_length=100), topic: str = "", flagged: bool = False,
                page: int = Query(1,ge=1,le=10000)):
    if topic and topic not in TOPICS:
        raise HTTPException(422,"Chủ đề không hợp lệ.")
    with engine.connect() as db:
        row=db.execute(text("""
            WITH hits AS (
              SELECT key,title,inn,volume,first_page,last_page,flags,topics
              FROM rag.monographs
              WHERE strpos(search_key,:term)>0 AND (:topic='' OR :topic=ANY(topics))
                AND (NOT :flagged OR cardinality(flags)>0)
            ), subset AS (
              SELECT * FROM hits ORDER BY volume,first_page,(split_part(key,'-',3))::int
              LIMIT 12 OFFSET :offset
            )
            SELECT (SELECT count(*) FROM hits) AS total,coalesce(json_agg(subset),'[]') AS items
            FROM subset
        """),dict(term=normalize(q),topic=topic,flagged=flagged,offset=(page-1)*12)).mappings().one()
    return {**row,"topics":TOPICS}


@router.get("/monographs/{code}")
def monograph(code: str):
    with engine.connect() as db:
        row=db.execute(text("SELECT * FROM rag.monographs WHERE key=:key"),dict(key=code)).mappings().first()
        if not row:
            raise HTTPException(404,"Không tìm thấy chuyên luận.")
        ids=list({span["id"] for section in row.sections for span in section["spans"]})
        pages={r.id:r for r in db.execute(text("""
            SELECT id,volume,page_no,original FROM rag.drafts WHERE id=ANY(:ids)
        """),dict(ids=ids))}
    for section in row.sections:
        parts=[]
        for span in section["spans"]:
            page=pages.get(span["id"])
            if (not page or page.volume!=row.volume or page.page_no!=span["page"]
                    or not 0<=span["start"]<span["end"]<=len(page.original)):
                raise HTTPException(409,"Nguồn đã thay đổi. Cần lập lại chỉ mục chuyên luận.")
            parts.append(page.original[span["start"]:span["end"]])
        section["body"]="\n\n".join(parts)
        section["label"]=TOPICS[section["topic"]]
        section["page_ref"]=f"Quyển {row.volume} · trang PDF "+page_numbers(section["spans"])
    return dict(row)


def page_numbers(spans):
    ranges=[]
    for span in spans:
        num=span["page"]
        if ranges and num==ranges[-1][1]+1:
            ranges[-1][1]=num
        else:
            ranges.append([num,num])
    return ", ".join(str(a) if a==b else f"{a}–{b}" for a,b in ranges)


@router.get("/{key}")
def detail(key:int):
    with engine.connect() as db:
        row=db.execute(text("SELECT * FROM rag.drafts WHERE id=:id"),dict(id=key)).mappings().first()
    if not row:
        raise HTTPException(404,"Không tìm thấy bản nháp.")
    return dict(row)


@router.get("/{key}/scan")
def scan(key:int):
    import pypdfium2 as pdf
    row=detail(key)
    if not row["volume"]:
        raise HTTPException(404,"Không có ảnh gốc.")
    with pdf_lock:
        with pdf.PdfDocument(f"/references/{row['volume']}.pdf") as doc:
            page=doc[row["page_no"]-1]
            buf=BytesIO()
            page.render(scale=1800/page.get_width()).to_pil().convert("RGB").save(buf,"JPEG",quality=91)
    return Response(buf.getvalue(),media_type="image/jpeg",headers={"Cache-Control":"private, no-store"})


@router.post("/{key}/publish",status_code=201)
def publish(key:int, data:Publication, user=Depends(staff)):
    if (not data.verified or data.topic not in rag.TOPICS
            or any(not 2<=len(name.strip())<=100 for name in data.names)):
        raise HTTPException(422,"Cần xác minh nội dung, chủ đề và tên liên quan.")
    row=detail(key)
    provenance={}
    if data.monograph is not None or data.section is not None:
        if not data.monograph or not data.section:
            raise HTTPException(422,"Thiếu chuyên luận hoặc mã đề mục.")
        article=monograph(data.monograph)
        section=next((s for s in article["sections"] if s["key"]==data.section),None)
        if not section or section["spans"][0]["id"]!=key:
            raise HTTPException(422,"Đề mục không khớp trang gốc.")
        row["page_ref"]=section["page_ref"]
        provenance=dict(monograph=data.monograph,section=data.section,spans=section["spans"])
    if not row["original"].strip():
        raise HTTPException(422,"Không có nội dung gốc để đối chiếu.")
    names=rag.names_for(data.ingredient,data.names)
    title=data.ingredient+" · "+rag.TOPICS[data.topic]
    label=title+" "+" ".join(names)+" "+data.content
    try:
        vector=rag.embed(label)
    except (ValueError, OSError, TypeError):
        raise HTTPException(503,"BGE-M3 chưa sẵn sàng, chưa công bố tài liệu.") from None
    with engine.begin() as db:
        db.execute(text("SELECT pg_advisory_xact_lock(:id)"), {"id":key})
        duplicate=db.scalar(text("""
            SELECT a.document_id FROM rag.active a JOIN rag.publications p USING(document_id)
            WHERE p.draft_id=:key AND a.topic=:topic AND a.active_ingredient=:ingredient
              AND a.content=:content AND coalesce(a.metadata->>'section','')=:section
        """),dict(key=key,topic=data.topic,ingredient=data.ingredient,content=data.content,section=data.section or ""))
        if duplicate:
            return {"document_id":duplicate}
        doc=repo.create_document(db,title=title,source_name=row["source_name"],
            active_ingredient=data.ingredient,version=row["version"]+"-"+uuid4().hex[:12],
            approved_at=datetime.now(timezone.utc))
        repo.create_chunk(db,document_id=doc["id"],chunk_index=0,section_title=rag.TOPICS[data.topic],
            content=data.content,embedding=vector,page_ref=row["page_ref"],
            metadata={**provenance,"source_url":row["source_url"],"edition":row["version"],"search":fold(label)})
        db.execute(text("""
            INSERT INTO rag.publications(document_id,draft_id,reviewer_id,names,topic,model)
            VALUES (:doc,:key,:uid,:names,:topic,:model)
        """),dict(doc=doc["id"],key=key,uid=user.id,names=names,topic=data.topic,model=rag.MODEL))
    return {"document_id":doc["id"]}
