"""Pharmacist-only local document review. Raw OCR never enters the answer view."""
from datetime import datetime, timezone
from io import BytesIO
import os
import re
from threading import Lock
from typing import Literal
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


Decision = Literal["", "source", "edited"]


class Publication(BaseModel):
    model_config = ConfigDict(extra="forbid", str_strip_whitespace=True)
    ingredient: str = Field(min_length=2,max_length=100)
    names: list[str] = Field(default_factory=list,max_length=8)
    content: str = Field(min_length=10,max_length=1500)
    topic: str
    verified: StrictBool
    monograph: str | None = None
    section: str | None = None
    review_id: int | None = None
    decision: Decision = ""
    revision: int | None = None
    resolution: str = Field(default="",max_length=1000)
    reference: str = Field(default="",max_length=100)
    quality_checked: StrictBool = False


class QualityCheck(BaseModel):
    content: str = Field(max_length=1500)


def review_warnings(db, original, ingredient, topic, content):
    body = " ".join(content.split())
    warnings = []
    if not re.search(r"[^\W\d_]{2,}\s+[^\W\d_]{2,}", body) or re.search(r"(.)\1{6}", body):
        warnings.append("Có chuỗi bất thường. Kiểm tra ký tự nhập thử hoặc lỗi nhận dạng.")
    size = len(" ".join(original.split()))
    if size and (len(body) * 3 < size or len(body) > 3 * size):
        warnings.append(f"Độ dài thay đổi nhiều so với bản gốc ({size} → {len(body)} ký tự).")
    duplicate = db.scalar(text(r"""
        SELECT chunk_id FROM rag.active WHERE active_ingredient=:name AND topic=:topic
        AND lower(regexp_replace(trim(content), '\s+', ' ', 'g'))=lower(:body)
        ORDER BY chunk_id LIMIT 1
    """),dict(name=ingredient,topic=topic,body=body))
    if duplicate is not None:
        warnings.append(f"Nội dung trùng đoạn đang công bố #{duplicate}. Kiểm tra lại mục và trang.")
    return warnings


@router.post("/drafts/{rid}/quality")
def check_quality(rid:int, data:QualityCheck):
    with engine.connect() as db:
        row = db.execute(text("""
            SELECT r.original,r.topic,m.title FROM rag.review r
            JOIN rag.monographs m ON m.key=r.article WHERE r.id=:rid
        """),dict(rid=rid)).first()
        if not row:
            raise HTTPException(404,"Không tìm thấy đoạn.")
        return review_warnings(db,row.original,row.title,row.topic,data.content)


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
            SELECT a.document_id,a.chunk_id,a.document_title,a.active_ingredient,a.names,
                   a.topic,a.section_title,a.content,a.source_name,a.page_ref,a.version,
                   a.metadata->>'edition' AS edition,a.metadata->>'source_url' AS source_url,
                   d.approved_at,p.reviewer_id,r.ref AS review_ref
            FROM rag.active a
            JOIN knowledge_documents d ON d.id=a.document_id
            JOIN rag.publications p ON p.document_id=a.document_id
            LEFT JOIN rag.review r ON r.document_id=a.document_id
            ORDER BY d.approved_at DESC,a.chunk_id DESC
        """)).mappings().all()


@router.get("/published/{doc}/history")
def publication_history(doc:int):
    with engine.connect() as db:
        row=db.execute(text("""
            SELECT r.original,r.history FROM rag.active a
            LEFT JOIN rag.review r ON r.document_id=a.document_id
            WHERE a.document_id=:id LIMIT 1
        """),dict(id=doc)).mappings().first()
    if row is None:
        raise HTTPException(404,"Nguồn đã thu hồi hoặc không tồn tại.")
    return row


@router.delete("/published/{doc}")
def withdraw(doc:int, user=Depends(staff)):
    with engine.begin() as db:
        changed=db.scalar(text("""
            UPDATE rag.publications SET withdrawn_by=:uid
            WHERE document_id=:id AND withdrawn_by IS NULL RETURNING document_id
        """),dict(uid=user.id,id=doc))
        if changed is None:
            raise HTTPException(404,"Không có nguồn đang hoạt động.")
        db.execute(text("""UPDATE rag.review SET state='changes', revision=revision+1,
            history=history || jsonb_build_array(jsonb_build_object('action','withdraw',
            'actor',CAST(:uid AS bigint),'at',now(),'document',document_id))
            WHERE document_id=:id"""),dict(id=doc,uid=user.id))
        db.execute(text("UPDATE knowledge_documents SET withdrawn_at=now() WHERE id=:id"),dict(id=doc))
    return {"withdrawn": True}


@router.get("/monographs")
def monographs(edition:str="", q: str = Query("",max_length=100), topic: str = "", flagged: bool = False,
                page: int = Query(1,ge=1,le=10000)):
    if topic and topic not in TOPICS:
        raise HTTPException(422,"Chủ đề không hợp lệ.")
    with engine.connect() as db:
        row=db.execute(text("""
            WITH hits AS (
              SELECT key,title,inn,edition,volume,first_page,last_page,flags,topics
              FROM rag.monographs
              WHERE (:edition='' OR edition=:edition) AND strpos(search_key,:term)>0 AND (:topic='' OR :topic=ANY(topics))
                AND (NOT :flagged OR cardinality(flags)>0)
            ), subset AS (
              SELECT * FROM hits ORDER BY edition,volume,first_page,key
              LIMIT 12 OFFSET :offset
            )
            SELECT (SELECT count(*) FROM hits) AS total,coalesce(json_agg(subset),'[]') AS items
            FROM subset
        """),dict(edition=edition,term=normalize(q),topic=topic,flagged=flagged,offset=(page-1)*12)).mappings().one()
    return {**row,"topics":TOPICS}


@router.get("/monographs/{code}")
def monograph(code: str):
    with engine.connect() as db:
        row=db.execute(text("SELECT * FROM rag.monographs WHERE key=:key"),dict(key=code)).mappings().first()
        if not row:
            raise HTTPException(404,"Không tìm thấy chuyên luận.")
        ids=list({span["id"] for section in row.sections for span in section["spans"]})
        pages={r.id:r for r in db.execute(text("""
            SELECT id,volume,page_no,original,version FROM rag.drafts WHERE id=ANY(:ids)
        """),dict(ids=ids))}
    for section in row.sections:
        parts=[]
        for span in section["spans"]:
            page=pages.get(span["id"])
            if (not page or page.version!=row.edition or page.volume!=row.volume or page.page_no!=span["page"]
                    or not 0<=span["start"]<span["end"]<=len(page.original)):
                raise HTTPException(409,"Nguồn đã thay đổi. Cần lập lại chỉ mục chuyên luận.")
            parts.append(page.original[span["start"]:span["end"]])
        section["body"]="\n\n".join(parts)
        section["label"]=TOPICS[section["topic"]]
        section["page_ref"]=("2018 · trang PDF " if row.edition=="2018" else f"2022 · Quyển {row.volume} · trang PDF ")+page_numbers(section["spans"])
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


class Edit(BaseModel):
    decision: Decision = ""
    revision: int
    content: str = Field(max_length=1500)
    changes: StrictBool=False
    resolution: str = Field(default="",max_length=1000)
    reference: str = Field(default="",max_length=100)


@router.get("/review-queue")
def queue(q:str="", topic:str="", state:str="", comparison:str="", page:int=Query(1,ge=1),
          verdict:str="", resume:int|None=Query(None,ge=0)):
    with engine.connect() as db:
        return db.execute(text("""
            WITH hits AS (
                SELECT r.id,r.article,r.topic,r.part,r.state,r.comparison,r.legacy_id,
                       m.title,m.edition,m.flags,a.verdict
                FROM rag.review r JOIN rag.monographs m ON m.key=r.article
                LEFT JOIN rag.ai_reviews a ON a.review_id=r.id
                WHERE strpos(m.search_key,:q)>0 AND (:topic='' OR r.topic=:topic)
                  AND ((:state='' AND r.state<>'published') OR r.state=:state)
                  AND (:status='' OR r.comparison=:status)
            ), filtered AS (
                SELECT *,row_number() OVER (ORDER BY
                  CASE verdict WHEN 'AI_REVIEWED' THEN 1 WHEN 'NEEDS_DECISION' THEN 2 ELSE 3 END,
                  legacy_id NULLS LAST,edition,title,id) AS position
                FROM hits WHERE :verdict='' OR verdict=:verdict
            ), following AS (
                SELECT id,position FROM filtered WHERE CAST(:resume AS bigint) IS NOT NULL
                    AND legacy_id IS NULL AND state<>'published'
                    AND verdict IS DISTINCT FROM 'REFERENCE_ONLY' AND topic=ANY(:allowed)
                ORDER BY (position>:resume) DESC,position LIMIT 1
            ), bounds AS (
                SELECT count(*) total,coalesce((SELECT (position-1)/20 FROM following),
                    least(:page-1,greatest(count(*)-1,0)/20)) AS idx FROM filtered
            )
            SELECT total,idx+1 AS page,(SELECT id FROM following) AS next_id,
                   (SELECT count(*) FROM rag.active) approved,
                   (SELECT count(*) FROM hits) AS pending,
                   EXISTS(SELECT FROM rag.review) AS has_reviews,
                   (SELECT json_object_agg(verdict,n) FROM
                     (SELECT verdict,count(*) n FROM hits WHERE verdict IS NOT NULL GROUP BY verdict) counts) stats,
                   coalesce((SELECT json_agg(f ORDER BY position) FROM filtered f
                             WHERE position BETWEEN idx*20+1 AND idx*20+20),'[]') items
            FROM bounds
        """),dict(q=normalize(q),topic=topic,state=state,status=comparison,verdict=verdict,
                  page=page,resume=resume,allowed=list(rag.TOPICS))).mappings().one()


@router.get("/monographs/{code}/compare")
def compare(code:str):
    with engine.connect() as db:
        return db.execute(text("""
            SELECT id,section,topic,part,comparison,candidates,revision,state
            FROM rag.review WHERE article=:key ORDER BY id
        """),dict(key=code)).mappings().all()


def source_section(article,key):
    item=monograph(article)
    section=next((s for s in item["sections"] if s["key"]==key),None)
    if not section:
        raise HTTPException(409,"Cần đối chiếu lại phiên bản.")
    return dict(article=article,title=item["title"],edition=item["edition"],flags=item["flags"],**section)


def suggested_note(source, other, ai):
    """Describe evidence only. Never assert pharmacist verification."""
    location=source["page_ref"]
    if other:
        location+=" ↔ "+other["page_ref"]
    reasons=" ".join(ai["reasons"]) if ai else ""
    evidence=ai["evidence"] if ai else {}
    fragments=[]
    if other:
        for before,after in evidence.get("ocr",[])[:2]:
            fragments.append(f'OCR 2022 “{before}”, bản 2018 “{after}”.')
        if not fragments and evidence.get("difference"):
            left,right=evidence["difference"]
            fragments.append(f'Khác biệt đầu tiên: “{left[:90]}” / “{right[:90]}”.')
    if not other:
        action="Xác minh phạm vi và hiệu lực của nguồn. Nếu thiếu căn cứ, yêu cầu sửa."
    elif ai and ai["verdict"]=="AI_REVIEWED":
        action="Đọc lại nội dung theo bản gốc trước khi ký."
    else:
        action="Kiểm tra ảnh gốc và các điều kiện áp dụng. Chỉ giữ nội dung có căn cứ, yêu cầu sửa nếu chưa rõ."
    return "\n".join(filter(None,[location[:180],reasons[:400]," ".join(fragments)[:260],"Đề xuất: "+action]))


@router.get("/drafts/{rid}")
def review_item(rid:int):
    with engine.connect() as db:
        row=db.execute(text("""SELECT r.*,to_jsonb(a) AS ai FROM rag.review r
            LEFT JOIN rag.ai_reviews a ON a.review_id=r.id WHERE r.id=:id"""),dict(id=rid)).mappings().first()
    if not row:
        raise HTTPException(404,"Không tìm thấy đoạn.")
    source=source_section(row.article,row.section)
    alternatives=[source_section(c["article"],c["section"]) for c in row.candidates]
    publishable=row.topic in rag.TOPICS and not row.legacy_id
    notes={}
    if publishable:
        for other in alternatives or [None]:
            notes[other["key"] if other else ""]=suggested_note(source,other,row.ai)
    return dict(row,source=source,alternatives=alternatives,publishable=publishable,
                suggested_notes=notes,needs_decision=bool(publishable and row.ai and
                    (row.ai["verdict"]=="NEEDS_DECISION" or row.comparison!="MATCHED" or source["flags"])))


def revise(db,rid,revision,content,state,uid,doc=None,note="",reference="",decision=""):
    found=db.scalar(text("""
        UPDATE rag.review SET history=history || jsonb_build_array(jsonb_build_object(
            'before',content,'after',CAST(:body AS text),'actor',CAST(:uid AS bigint),
            'at',now(),'action',CAST(:state AS text),'note',CAST(:note AS text),
            'reference',CAST(:reference AS text),'decision',CAST(:decision AS text))),
            state=:state,revision=revision+1,content=:body,document_id=:doc
        WHERE id=:id AND revision=:rev AND state!='published' RETURNING revision
    """),dict(id=rid,rev=revision,body=content,uid=uid,state=state,doc=doc,note=note,
              reference=reference,decision=decision))
    if not found:
        raise HTTPException(409,"Đoạn đã thay đổi, hãy mở lại.")
    return found


@router.put("/drafts/{rid}")
def save_review(rid:int,data:Edit,user=Depends(staff)):
    with engine.begin() as db:
        return {"revision":revise(db,rid,data.revision,data.content,
                                  "changes" if data.changes else "draft",user.id,
                                  note=data.resolution,reference=data.reference,
                                  decision="" if data.changes else data.decision)}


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
        with pdf.PdfDocument("/references/2018.pdf" if row["version"]=="2018" else f"/references/{row['volume']}.pdf") as doc:
            page=doc[row["page_no"]-1]
            buf=BytesIO()
            page.render(scale=1800/page.get_width()).to_pil().convert("RGB").save(buf,"JPEG",quality=91)
    return Response(buf.getvalue(),media_type="image/jpeg",headers={"Cache-Control":"private, no-store"})


def publication_permissions(row, review_id, signed_at):
    """Only the review demo opts into continuous grants for signed DTQG 2018."""
    if (os.getenv("CONSULT_SIGNED_DTQG_EXPORT") == "1" and review_id is not None
            and row["ref"].startswith("dtqg:") and row["version"] == "2018"
            and row["source_name"] == "Dược thư Quốc gia Việt Nam"):
        return dict(external_allowed=True, external_batch="review28-luna-032",
                    external_granted_at=signed_at.isoformat())
    return dict(external_allowed=False)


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
    with engine.begin() as db:
        db.execute(text("SELECT pg_advisory_xact_lock(:id)"), {"id":key})
        if data.review_id is not None:
            r=db.execute(text("SELECT * FROM rag.review WHERE id=:id FOR UPDATE"),
                         dict(id=data.review_id)).mappings().first()
            if not r or r.revision!=data.revision or r.state=="published":
                raise HTTPException(409,"Mở lại bản nháp mới nhất.")
            if (r.legacy_id or not data.monograph or r.article!=data.monograph or r.section!=data.section
                    or r.topic!=data.topic or normalize(article["title"])!=normalize(data.ingredient)):
                raise HTTPException(422,"Sai hoạt chất, nguồn hoặc chủ đề.")
            if r.candidates and data.reference not in [c["section"] for c in r.candidates]:
                raise HTTPException(422,"Chọn nguồn đối chiếu.")
            ai=db.scalar(text("SELECT verdict FROM rag.ai_reviews WHERE review_id=:id"),dict(id=r.id))
            if ai=="REFERENCE_ONLY":
                raise HTTPException(422,"Nội dung chỉ dành cho tham khảo.")
            requires_review=r.comparison!="MATCHED" or article["flags"] or ai=="NEEDS_DECISION"
            if requires_review and ai and not data.decision:
                raise HTTPException(422,"Chọn cách xử lý khác biệt trước khi ký.")
            if requires_review and not data.resolution:
                raise HTTPException(422,"Dùng ghi chú đề xuất hoặc bổ sung kết quả đối chiếu.")
            warnings=review_warnings(db,r.original,article["title"],r.topic,data.content)
            if warnings and not data.quality_checked:
                raise HTTPException(422," ".join(warnings)+" Hãy kiểm tra và xác nhận cảnh báo trước khi ký.")
            provenance.update(review_id=r.id,part=r.part,reference=data.reference)
        elif row["ref"].startswith("dtqg:") and (row["version"]=="2018" or db.scalar(
                text("SELECT EXISTS(SELECT 1 FROM rag.review)"))):
            raise HTTPException(422,"Hãy duyệt từ hàng chờ đối chiếu.")
        duplicate=db.scalar(text("""
            SELECT a.document_id FROM rag.active a JOIN rag.publications p USING(document_id)
            WHERE p.draft_id=:key AND a.topic=:topic AND a.active_ingredient=:ingredient
              AND a.content=:content AND coalesce(a.metadata->>'section','')=:section
        """),dict(key=key,topic=data.topic,ingredient=data.ingredient,content=data.content,section=data.section or ""))
        if duplicate and data.review_id is None:
            return {"document_id":duplicate}
        signed_at=datetime.now(timezone.utc)
        doc=repo.create_document(db,title=title,source_name=row["source_name"],
            active_ingredient=data.ingredient,version=row["version"]+"-"+uuid4().hex[:12],
            approved_at=signed_at)
        repo.create_chunk(db,document_id=doc["id"],chunk_index=0,section_title=rag.TOPICS[data.topic],
            content=data.content,embedding=None,page_ref=row["page_ref"],
            metadata={**provenance,**publication_permissions(row,data.review_id,signed_at),
                      "source_url":row["source_url"],"edition":row["version"],"search":fold(label)})
        db.execute(text("""
            INSERT INTO rag.publications(document_id,draft_id,reviewer_id,names,topic,model)
            VALUES (:doc,:key,:uid,:names,:topic,:model)
        """),dict(doc=doc["id"],key=key,uid=user.id,names=names,topic=data.topic,model="lexical-v1"))
        if data.review_id is not None:
            revise(db,r.id,r.revision,data.content,"published",user.id,doc["id"],data.resolution,data.reference,data.decision)
    return {"document_id":doc["id"]}
