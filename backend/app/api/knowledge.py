"""Pharmacist curation and indexing. Drafts never enter retrieval."""
import json
import httpx
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy import text
from pydantic import BaseModel, Field
from app.api.auth import pharmacist
from app.core.ai import call, LocalEncoder
from app.core.db import engine
from app.demo.dav_terms import ingredient_parts, SYNONYMS
from app.demo.catalog import fold

router=APIRouter(prefix="/api/v1/knowledge",dependencies=[Depends(pharmacist)])


class Review(BaseModel):
    edit_version:int
    medicine_id:int
    sections:dict[str,str]
    verified:bool=False


@router.get("")
def documents():
    with engine.connect() as db:
        return db.execute(text("""SELECT d.id,d.title,d.normalized_ingredient,d.version,d.approved_at,
            d.withdrawn_at,d.source_url,d.license,d.dav_id,d.edit_version,m.name,m.strength,m.form,
            json_agg(json_build_object('topic',c.topic,'excerpt',c.source_excerpt,'body',c.body)
                     ORDER BY c.id) sections
            FROM knowledge_documents d JOIN medicines m ON m.id=d.medicine_id
            JOIN knowledge_chunks c ON c.document_id=d.id
            WHERE d.normalized_ingredient IS NOT NULL GROUP BY d.id,m.id ORDER BY d.id""")).mappings().all()


@router.post("/{doc}/approve")
def publish(doc:int,data:Review,user=Depends(pharmacist)):
    with engine.connect() as db:
        source=db.execute(text("""SELECT d.*,m.ingredient,m.name,m.strength,m.form FROM knowledge_documents d
                JOIN dav_catalog m ON m.id=:med WHERE d.id=:d AND d.approved_at IS NULL"""),
                dict(med=data.medicine_id,d=doc)).mappings().first()
        chunks=db.execute(text("SELECT id,topic FROM knowledge_chunks WHERE document_id=:d ORDER BY id"),
                          dict(d=doc)).mappings().all()
    if not source or not data.verified or not source.license or not source.source_url or not source.normalized_ingredient:
        raise HTTPException(422,"Kiểm tra nguồn, giấy phép và liên kết DAV.")
    label=fold(source.normalized_ingredient)
    if ingredient_parts(source.ingredient)[0]!=SYNONYMS.get(label,label):
        raise HTTPException(422,"Chưa xác minh được hoạt chất đơn của sản phẩm DAV.")
    if not chunks or set(data.sections)!={c.topic for c in chunks} or any(
            not s.strip() or len(s)>8000 for s in data.sections.values()):
        raise HTTPException(422,"Cần nội dung tiếng Việt cho từng mục, tối đa 8.000 ký tự.")
    try:
        vectors=call("embed",items=[f"{label} {source.name} {source.strength} {source.form} {c.topic} {data.sections[c.topic]}" for c in chunks])
        if len(vectors)!=len(chunks) or any(len(v)!=1024 for v in vectors):
            raise ValueError()
    except (httpx.HTTPError,ValueError,OSError):
        raise HTTPException(503,"BGE-M3 chưa sẵn sàng. Tài liệu vẫn ở trạng thái nháp.") from None
    with engine.begin() as db:
        changed=db.scalar(text("""UPDATE knowledge_documents SET approved_at=now(),reviewer_id=:u,
            dav_id=:med,edit_version=edit_version+1 WHERE id=:d AND edit_version=:v
            AND approved_at IS NULL AND withdrawn_at IS NULL RETURNING id"""),
            dict(u=user["id"],med=data.medicine_id,d=doc,v=data.edit_version))
        if not changed:
            raise HTTPException(409,"Tài liệu đã thay đổi.")
        for c,v in zip(chunks,vectors):
            db.execute(text("UPDATE knowledge_chunks SET body=:body WHERE id=:i"),dict(body=data.sections[c.topic],i=c.id))
            db.execute(text("""INSERT INTO knowledge_embeddings(chunk_id,model_name,dimensions,embedding_json)
                VALUES(:i,:model,1024,CAST(:vec AS jsonb))"""),dict(i=c.id,model=LocalEncoder.model_name,vec=json.dumps(v)))
    return {"approved":True}


@router.post("/{doc}/withdraw")
def withdraw(doc:int,edit_version:int,user=Depends(pharmacist)):
    with engine.begin() as db:
        if not db.scalar(text("""UPDATE knowledge_documents SET withdrawn_at=now(),withdrawn_by=:u,
                edit_version=edit_version+1 WHERE id=:d AND edit_version=:v AND approved_at IS NOT NULL
                AND withdrawn_at IS NULL RETURNING id"""),dict(u=user["id"],v=edit_version,d=doc)):
            raise HTTPException(409,"Tài liệu đã thay đổi.")
    return {"withdrawn":True}

