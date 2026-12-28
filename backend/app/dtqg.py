"""Transactional local import and comparison. Never publishes a draft."""
from collections import Counter, defaultdict
from hashlib import sha256
from pathlib import Path
import json
import os
import re
import sys

from sqlalchemy import text
from app.core.db import engine
from app.monographs import segment, normalize, HEADINGS
from app.services.ai.rag import names_for


def chunks(body):
    # Split only after sentences. Long unbroken passages require human editing.
    current = ""
    for sentence in re.split(r"(?<=[.!?])\s+(?=[A-ZÀ-Ỹ0-9])", " ".join(body.split())):
        if current and len(current)+1+len(sentence)>1500:
            yield current
            current=""
        current=(current+" "+sentence).strip()
    if current:
        yield current


def ingest(db, path):
    rows=[]
    with open(path,encoding="utf8") as f:
        for n,line in enumerate(f,1):
            p=json.loads(line)
            if p["n"]!=n or (rows and p["sha"]!=rows[0]["sha"]):
                raise ValueError("Invalid page sequence")
            rows.append(dict(n=n,sha=p["sha"],body=p["body"],search=normalize(p["body"]),
                             ref=f"dtqg:2018:{n}",label=f"2018 · PDF {n}"))
    if len(rows)!=1668 or rows[0]["sha"]!=sha256(Path("/references/2018.pdf").read_bytes()).hexdigest():
        raise ValueError("Unexpected PDF or page count")
    db.execute(text("""
        INSERT INTO rag.drafts(ref,source_name,version,page_ref,volume,page_no,original,search_key,fingerprint)
        VALUES (:ref,'Dược thư Quốc gia Việt Nam','2018',:label,1,:n,:body,:search,:sha)
        ON CONFLICT(ref) DO NOTHING
    """),rows)
    pages=list(db.execute(text("""
        SELECT id,volume,page_no,original,fingerprint FROM rag.drafts
        WHERE ref LIKE 'dtqg:2018:%' ORDER BY page_no
    """)).mappings())
    if len(pages)!=len(rows) or any(p.original!=r["body"] or p.fingerprint!=r["sha"]
                                   for p,r in zip(pages,rows)):
        raise ValueError("Source changed")
    HEADINGS["duoc ly va co che tac dung"]="mechanism"
    items=segment(p for p in pages if 101<=p.page_no<=1496)
    if not items or not any(x["title"]=="IBUPROFEN" for x in items):
        raise ValueError("Missing monographs")
    counts=Counter(i["title"] for i in items)
    for item in items:
        if counts[item["title"]]>1:
            item["flags"].append("Trùng tên chuyên luận. Kiểm tra phạm vi sử dụng.")
        if item["title"]=="SALBUTAMOL":
            first=item["sections"][0]["spans"][0]
            identity=pages[first["page"]-1].original[first["start"]:first["end"]]
            context=re.search(r"\(Dùng trong [^)]+\)",identity)
            if context:
                item["title"]+=" "+context[0].upper()
        item["key"]="2018-"+item["key"]
        item["topics"]=list(dict.fromkeys(s["topic"] for s in item["sections"]))
        item["sections"]=json.dumps(item["sections"])
    db.execute(text("""
        INSERT INTO rag.monographs(key,title,inn,volume,first_page,last_page,search_key,flags,topics,sections,edition)
        VALUES (:key,:title,:inn,:volume,:first_page,:last_page,:search_key,:flags,:topics,CAST(:sections AS jsonb),'2018')
        ON CONFLICT(key) DO NOTHING
    """),items)
    print("2018",len(pages),"pages",len(items),"articles; empty:",[p.page_no for p in pages if not p.original])


def compare(db):
    pages=dict(db.execute(text("SELECT id,original FROM rag.drafts WHERE ref LIKE 'dtqg:%'")).all())
    articles=list(db.execute(text("SELECT * FROM rag.monographs ORDER BY key")).mappings())
    by_key={a.key:a for a in articles}
    lookup=defaultdict(set)
    atc=defaultdict(set)
    def body(s):
        return "\n".join(pages[r["id"]][r["start"]:r["end"]] for r in s["spans"])
    def labels(a):
        return {normalize(n) for name in (a.title,a.inn) if name for n in names_for(name,[]) if len(n)>2}
    def codes(a):
        return set(re.findall(r"\b[A-Z]\d\d[A-Z]{2}\d\d\b",body(a.sections[0])))
    for a in articles:
        if a.edition=="2022":
            for code in codes(a):
                atc[code].add(a.key)
            for label in labels(a):
                lookup[label].add(a.key)
    paired=set()
    pending=[]
    def add(a,s,status,refs):
        for idx,content in enumerate(chunks(body(s)),1):
            pending.append(dict(ref=f"{a.key}:{s['key']}:{idx}",article=a.key,section=s["key"],
                topic=s["topic"],part=idx,comparison=status,candidates=json.dumps(refs),
                original=content,content=content if len(content)<=1500 else ""))
    for a in articles:
        if a.edition!="2018":
            continue
        matches=sorted(set().union(*(lookup[n] for n in labels(a))))
        tentative=not matches
        if tentative:
            matches=sorted(set().union(*(atc[code] for code in codes(a))))
        confirmed=[k for k in matches if codes(a)&codes(by_key[k])]
        if len(confirmed)==1:
            matches=confirmed
        for s in a.sections:
            refs=[dict(article=k,section=t["key"]) for k in matches for t in by_key[k].sections
                  if t["topic"]==s["topic"]]
            paired.update((r["article"],r["section"]) for r in refs)
            if not refs:
                status="ONLY_2018"
            elif tentative or len(matches)!=1 or len(refs)!=1 or (codes(a) and codes(by_key[matches[0]]) and not confirmed):
                status="AMBIGUOUS"
            else:
                other=by_key[matches[0]]
                t=next(x for x in other.sections if x["key"]==refs[0]["section"])
                value=body(t)
                if other.flags or "�" in value or len(value.strip())<10:
                    status="OCR_ERROR"
                else:
                    status="MATCHED" if " ".join(body(s).split())==" ".join(value.split()) else "DIFFERENT"
            add(a,s,status,refs)
    for a in articles:
        if a.edition=="2022":
            for s in a.sections:
                if (a.key,s["key"]) not in paired:
                    add(a,s,"ONLY_2022",[])
    db.execute(text("""
        INSERT INTO rag.review(ref,article,section,topic,part,comparison,candidates,original,content)
        VALUES (:ref,:article,:section,:topic,:part,:comparison,CAST(:candidates AS jsonb),:original,:content)
        ON CONFLICT(ref) DO NOTHING
    """),pending)
    print(Counter(p["comparison"] for p in pending))

def transition(db):
    archived=db.scalar(text("SELECT count(*) FROM rag.review WHERE legacy_id IS NOT NULL"))
    if archived==10:
        return
    if archived:
        raise ValueError("Partial legacy archive")
    if db.scalar(text("SELECT count(*) FROM rag.drafts WHERE ref LIKE 'dtqg:2022:%'"))!=1838:
        raise ValueError("Incomplete reference edition")
    old=db.execute(text("""
        SELECT document_id,metadata->>'monograph' AS article, metadata->>'section' AS section,
               topic,content FROM rag.active
        WHERE upper(active_ingredient)='IBUPROFEN' AND metadata->>'edition'='2022'
    """)).mappings().all()
    if len(old)!=10:
        raise ValueError("Expected ten legacy Ibuprofen records. Check before switching.")
    for row in old:
        topic=db.scalar(text("""
            SELECT s->>'topic' FROM rag.monographs m, jsonb_array_elements(m.sections) s
            WHERE key=:article AND s->>'key'=:section
        """),row)
        if not topic:
            raise ValueError("Missing legacy section")
        refs=db.scalar(text("""
            SELECT jsonb_agg(DISTINCT jsonb_build_object('article',article,'section',section))
            FROM rag.review WHERE candidates @> jsonb_build_array(jsonb_build_object(
                'article',CAST(:article AS text),'section',CAST(:section AS text)))
        """),row)
        db.execute(text("""
            INSERT INTO rag.review(ref,article,section,topic,part,comparison,candidates,original,
                content,legacy_id,state)
            VALUES (:ref,:article,:section,:topic,0,:status,CAST(:refs AS jsonb),:content,
                :content,:document_id,'changes')
        """),dict(row,topic=topic,ref="legacy-"+str(row.document_id),refs=json.dumps(refs or []),
                  status="WRONG_TOPIC" if topic in ("identity","kinetics") else "LEGACY"))
        db.execute(text("UPDATE knowledge_documents SET withdrawn_at=now() WHERE id=:document_id"),row)
    print("Archived",len(old))


if __name__=="__main__":
    if os.getenv("DB_TARGET","local")!="local":
        raise RuntimeError("Local only")
    with engine.begin() as db:
        db.execute(text("SELECT pg_advisory_xact_lock(160041)"))
        if db.scalar(text("SELECT count(*) FROM rag.monographs WHERE edition='2022'"))!=730:
            raise ValueError("Load and verify the 730 reference monographs before comparison.")
        ingest(db,sys.argv[1])
        compare(db)
        if "--switch" in sys.argv:
            transition(db)
