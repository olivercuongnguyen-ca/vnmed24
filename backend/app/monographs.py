"""Derive review-only monographs from the pinned 2022 OCR page snapshot."""
from dataclasses import dataclass
import hashlib
import json
import re

from app.dav import fold

# The ranges are PDF ordinals, not printed page numbers.
BOUNDS = {1: (118,870), 2: (6,847)}
TOPICS = {
    "identity": "Nhận dạng", "form": "Dạng thuốc và hàm lượng",
    "mechanism": "Dược lực học", "kinetics": "Dược động học",
    "usage": "Chỉ định", "contra": "Chống chỉ định", "warnings": "Thận trọng",
    "pregnancy": "Thời kỳ mang thai", "nursing": "Thời kỳ cho con bú",
    "effects": "Tác dụng không mong muốn", "management": "Xử trí ADR",
    "administration": "Liều lượng và cách dùng", "interactions": "Tương tác thuốc",
    "storage": "Bảo quản", "incompatible": "Tương kỵ", "overdose": "Quá liều và xử trí",
}
HEADINGS = {fold(name): key for key,name in TOPICS.items() if key!="identity"}
HEADINGS.update({"tac dung khong mong muon adr":"effects","huong dan cach xu tri adr":"management",
                 "lieu dung va cach dung":"administration", "do on dinh va bao quan":"storage",
                 "tuong tac":"interactions", "duoc luc":"mechanism", "duoc dong":"kinetics",
                 "qua lieu va cach xu tri":"overdose", "tac dung phu":"effects"})
INN = re.compile(r"^(?:[a-z]{1,2} )?[tlf]?en (?:chung )?quoc te\b")
ATC = re.compile(r"^(?:[a-z] )?ma *atc\b")
END = re.compile(r"^(?:[a-z] )?cap nhat (?:lan )?cuoi\b")


@dataclass
class Line:
    page: dict
    text: str
    start: int
    end: int
    key: str


def normalize(s):
    return re.sub(r"[^a-z0-9]+", " ", fold(s)).strip()


def duplicate_pages(pages):
    """Keep later scans of out-of-order repeats. Never bridge an uncertain gap."""
    window, skip = [], {}
    for p in pages:
        n=p["page_no"]
        words=normalize(p["original"]).split()
        grams=set(zip(words,words[1:],words[2:]))
        for before,other in window:
            if len(grams)>100 and len(grams & other) >= .80*max(len(grams),len(other)):
                if n==before+1:
                    skip[n]=before
                else:
                    skip[before]=n
        window=(window+[(n,grams)])[-8:]
    return skip


def lines(p):
    for match in re.finditer(r"[^\n]+",p["original"]):
        s = match[0].strip()
        if s:
            yield Line(p,s,match.start(),match.end(),normalize(s))


def heading(line):
    key = line.key
    if len(key)>48:
        return None
    return HEADINGS.get(key) or HEADINGS.get(re.sub(r"^[a-z] | [a-z]$", "", key))


def title_before(rows, i):
    for j in range(i-1,max(i-10,-1),-1):
        s=rows[j].text.strip(" _.;|!‘’“”'~*:-")
        if END.match(rows[j].key) or heading(rows[j]):
            break
        if not 3<=len(s)<=105 or s.startswith("("):
            continue
        base=s.split("(")[0]
        letters=[c for c in base if c.isalpha()]
        if len(letters)>=3 and sum(c.isupper() for c in letters)>=.74*len(letters):
            s=re.sub(r"^[^\W\d_]{1,2}\s+(?=[A-Z]{3})","",s)
            if j and (rows[j-1].text.endswith(" VÀ") or s.endswith("CỘNG HỢP")) and rows[j-1].text.isupper():
                j-=1
                s=rows[j].text+" "+s
            return j, re.sub(r"^(?:[\W_]|[0-9] )+", "", s).strip(",. ")
    return None


def anchors(rows):
    last=-100
    for i,line in enumerate(rows):
        inn=INN.match(line.key)
        atc=ATC.match(line.key)
        if not inn and not atc:
            continue
        if atc and i-last<=8:
            continue
        nearby=rows[i+1:i+9]
        supported=any(ATC.match(x.key) or x.key.startswith("loai thuoc") or heading(x)=="form"
                      for x in nearby)
        title=title_before(rows,i)
        if not title and not supported:
            continue
        if i-last<4 and not title:
            continue
        last=i
        label=re.split(r"[:：]",line.text,maxsplit=1)[-1].strip(" _.|") if inn else ""
        start,name=title or (i,label or "Chưa rõ tên")
        flags=[]
        if (not title or not inn or not supported or not line.key.startswith("ten chung quoc te")
                or not name.isupper() or name.count("(")!=name.count(")") or not name.strip()):
            flags.append("Kiểm tra tên và mốc bắt đầu")
        yield start,name,label,flags


def slices(rows):
    spans=[]
    for line in rows:
        p=line.page
        if spans and spans[-1]["id"]==p["id"]:
            spans[-1]["end"]=line.end
        else:
            spans.append(dict(id=p["id"],page=p["page_no"],start=line.start,end=line.end))
    return spans


def split_block(rows, volume, repeats):
    found=list(anchors(rows))
    for n,(start,title,inn,flags) in enumerate(found):
        limit=found[n+1][0] if n+1<len(found) else len(rows)
        if limit<=start:
            continue
        end=next((j for j in range(start,limit) if END.match(rows[j].key)
                  or (rows[j].page.get("fingerprint") and rows[j].key in
                      {"thong tin qui che","thong tin quy che","ten thuong mai"})),None)
        if end is None:
            flags.append("Chưa thấy mốc cập nhật cuối bài")
            end=limit
        body=rows[start:end]
        if not body:
            continue
        first,last=body[0].page["page_no"],body[-1].page["page_no"]
        for duplicate,kept in repeats.items():
            if first-1<=duplicate<=last+1 or first<=kept<=last:
                flags.append(f"Trang PDF {duplicate} nghi trùng {kept}, đã bỏ khỏi đoạn ghép")
        cuts=[(0,"identity")]
        for i,line in enumerate(body[1:],1):
            topic=heading(line)
            if topic:
                cuts.append((i,topic))
        if len(cuts)<6 or last-first>6 or len(cuts)!=len({t for _,t in cuts}):
            flags.append("Kiểm tra phạm vi chuyên luận")
        key=f"{volume}-{first}-{body[0].start}"
        sections=[]
        for index,(offset,topic) in enumerate(cuts):
            stop=cuts[index+1][0] if index+1<len(cuts) else len(body)
            spans=slices(body[offset:stop])
            digest=hashlib.sha256(json.dumps([key,topic,spans]).encode()).hexdigest()[:20]
            sections.append(dict(key=digest,topic=topic,spans=spans))
        yield dict(key=key,title=title,inn=inn,volume=volume,first_page=first,last_page=last,
                   search_key=normalize(title+" "+inn),flags=flags,sections=sections)


def segment(pages):
    result=[]
    block=[]
    def flush():
        if block:
            repeats=duplicate_pages(block)
            rows=[]
            for p in block:
                n=p["page_no"]
                if n in repeats:
                    if repeats[n]!=n-1 and rows:
                        result.extend(split_block(rows,block[0]["volume"],repeats))
                        rows=[]
                    continue
                rows.extend(lines(p))
            result.extend(split_block(rows,block[0]["volume"],repeats))
            block.clear()
    for p in pages:
        if block and (block[-1]["volume"]!=p["volume"] or block[-1]["page_no"]+1!=p["page_no"]):
            flush()
        block.append(p)
    flush()
    return result


def rebuild(db):
    from sqlalchemy import text
    db.execute(text("SELECT pg_advisory_xact_lock(160041)"))
    pages=db.execute(text("""
        SELECT id,volume,page_no,original FROM rag.drafts
        WHERE ref LIKE 'dtqg:2022:%' AND version='2022' ORDER BY volume,page_no
    """)).mappings()
    items=segment(p for p in pages if p["volume"] in BOUNDS
                  and BOUNDS[p["volume"]][0]<=p["page_no"]<=BOUNDS[p["volume"]][1])
    if not items:
        raise ValueError("No monographs detected")
    for item in items:
        item["topics"]=list(dict.fromkeys(s["topic"] for s in item["sections"]))
        item["sections"]=json.dumps(item["sections"])
    db.execute(text("""
        INSERT INTO rag.monographs(key,title,inn,volume,first_page,last_page,search_key,flags,topics,sections)
        VALUES (:key,:title,:inn,:volume,:first_page,:last_page,:search_key,:flags,:topics,CAST(:sections AS jsonb))
        ON CONFLICT (key) DO UPDATE SET title=excluded.title,inn=excluded.inn,
          last_page=excluded.last_page,search_key=excluded.search_key,flags=excluded.flags,
          topics=excluded.topics,sections=excluded.sections
    """),items)
    db.execute(text("DELETE FROM rag.monographs WHERE edition='2022' AND NOT (key=ANY(:keys))"),
               dict(keys=[item["key"] for item in items]))
    return len(items)


if __name__=="__main__":
    import os
    from app.core.db import engine
    from sqlalchemy import text
    if os.getenv("DB_TARGET","local")!="local":
        raise RuntimeError("Local only")
    with engine.begin() as db:
        if db.scalar(text("SELECT count(*) FROM rag.drafts WHERE ref LIKE 'dtqg:2022:%'"))!=1838:
            raise RuntimeError("Both full OCR volumes are required")
        print("Monographs:",rebuild(db))
