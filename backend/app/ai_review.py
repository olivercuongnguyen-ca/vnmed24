"""Offline, extractive pre-review. No publication or edits to human work."""
from collections import Counter, defaultdict
from hashlib import sha256
from math import log
import json
import os
import re
import unicodedata

from sqlalchemy import text

from app.core.db import engine
from app.monographs import TOPICS
from app.services.ai.rag import TOPICS as ANSWER_TOPICS

VERSION = "dtqg-nb-extractive-1"
WORDS = re.compile(r"[^\W\d_]+", re.UNICODE)
MEASURE = re.compile(r"\d+(?:[.,]\d+)?\s*(?:%|µg|mcg|mg|ml|kg|gam|g\b|giờ|ngày|tuổi|lần)?", re.I)
NEGATION = re.compile(r"\b(?:không|chưa|tránh|cấm|chống chỉ định|ngừng|phải|chỉ khi)\b", re.I)
DOSE = re.compile(r"\d\s*(?:µg|mcg|mg|ml|gam|viên|ống|lần|g\b)|\bliều dùng\b", re.I)
# Permit only typographical hints independently supported by matching context.
TYPOS = {"mật":"mặt", "tìm":"tim", "khói":"khối", "đụng":"dụng", "tiêu":"tiểu",
         "tuôi":"tuổi", "rồi":"rối", "miệt":"mệt", "đài":"dài", "thắng":"tháng",
         "có":"cố", "thẻ":"thể", "thê":"thể", "thiểu":"thiếu", "ngửa":"ngứa"}


def clean(value):
    return " ".join(unicodedata.normalize("NFC",value).replace("\u00ad","").split())


def features(value):
    words=WORDS.findall(value.casefold())
    return set(words) | {a+" "+b for a,b in zip(words,words[1:])}


class TopicModel:
    """Binary term multinomial NB. Exclude the current article when scoring it."""
    def __init__(self, articles, bodies):
        self.freq=defaultdict(Counter)
        self.totals=Counter()
        self.articles=articles
        self.bodies=bodies
        for a in articles.values():
            if a.edition!="2018" or a.flags:
                continue
            for s in a.sections:
                tokens=features(bodies[a.key,s["key"]])
                self.totals[s["topic"]]+=len(tokens)
                for token in tokens:
                    self.freq[token][s["topic"]]+=1
        self.offset=len(self.freq)*0.1
        self.last=None

    def predict(self,key,content):
        if self.last!=key:
            self.last=key
            self.exclude=defaultdict(Counter)
            self.sizes=Counter()
            a=self.articles[key]
            if a.edition=="2018" and not a.flags:
                for s in a.sections:
                    terms=features(self.bodies[key,s["key"]])
                    self.exclude[s["topic"]].update(terms)
                    self.sizes[s["topic"]]+=len(terms)
        terms=[w for w in features(content) if w in self.freq and self.freq[w].total()>=5]
        if len(terms)<5:
            return None
        def score(topic):
            norm=self.totals[topic]-self.sizes[topic]+self.offset
            return sum(log(self.freq[w][topic]-self.exclude[topic][w]+0.1) for w in terms)/len(terms)-log(norm)
        return max(self.totals,key=score)


def differences(a,b):
    """Show the first differing span with adjacent words, even on very long sections."""
    left,right=a.split(),b.split()
    i=next((k for k,(x,y) in enumerate(zip(left,right)) if x!=y),min(len(left),len(right)))
    return [" ".join(xs[max(0,i-4):i+8]) for xs in (left,right)]


def ocr_hints(base,scan):
    pattern=r"\w+|[^\w\s]"
    words=re.findall(pattern,scan.lower())
    trusted=" "+" ".join(re.findall(pattern,base.lower()))+" "
    hints=[]
    for i in range(2,len(words)-2):
        token=words[i]
        if token not in TYPOS:
            continue
        window=words[i-2:i+3]
        before=" ".join(window)
        window[2]=TYPOS[token]
        after=" ".join(window)
        if " "+after+" " in trusted and " "+before+" " not in trusted:
            hints.append([before,after])
    return hints[:5]


def prepare(row,title):
    # Keep every sentence, number and qualification. No completion of truncated text.
    body=clean(row.original)
    if row.legacy_id or row.topic not in ANSWER_TOPICS or not 10<=len(body)<=1500:
        return None
    prefix=TOPICS[row.topic]
    if row.part==1 and body.startswith(prefix+" "):
        body=body[len(prefix):].strip()
    if not body or body.startswith("(ADR)"):
        body=clean(row.original)
    label=f"{title} – {ANSWER_TOPICS[row.topic]}\n"
    result=label+body if len(label+body)<=1500 else clean(row.original)
    return result if result!=row.original else None


def analyze(row,article,section,source,other,guess):
    reasons=[]
    evidence={"predicted":guess}
    if row.legacy_id:
        reasons.append("Lưu lịch sử. Đối chiếu bản 2018 trước khi biên tập lại.")
    if row.topic not in ANSWER_TOPICS:
        reasons.append("Đề mục tham khảo ngoài các chủ đề hỏi đáp.")
    if row.comparison=="WRONG_TOPIC" or section["topic"]!=row.topic:
        reasons.append("Đã gán sai chủ đề. Kiểm tra lại nhãn gốc.")
    if article.flags:
        reasons.append("Kiểm tra tên thuốc và ranh giới chuyên luận trên trang gốc.")
    if row.comparison=="AMBIGUOUS" or len(row.candidates)>1:
        reasons.append("Cần xác định đúng liên kết giữa hai chuyên luận.")
    if row.comparison=="OCR_ERROR" or "�" in row.original:
        reasons.append("Nguồn có cảnh báo OCR. Kiểm tra ảnh gốc.")
    if not other:
        reasons.append("Chưa có đề mục đối ứng để kiểm tra phiên bản.")
    elif source!=other:
        evidence["difference"]=differences(source,other)
        if MEASURE.findall(source)!=MEASURE.findall(other):
            reasons.append("Khác chuỗi số hoặc đơn vị trong đề mục.")
        if NEGATION.findall(source)!=NEGATION.findall(other):
            reasons.append("Khác từ phủ định hoặc điều kiện sử dụng trong đề mục.")
        if source.casefold()!=other.casefold():
            reasons.append("Hai đề mục khác văn bản. Xác minh trước khi dùng.")
        if article.edition=="2018":
            evidence["ocr"]=ocr_hints(source,other)
    if guess and guess!=row.topic:
        reasons.append("Mô hình gợi ý chủ đề khác: "+TOPICS[guess]+".")
    if not 10<=len(row.original.strip())<=1500:
        reasons.append("Đoạn ngoài giới hạn 10–1500 ký tự. Cần biên tập thủ công.")
    if row.part>1 or row.original.count("(")!=row.original.count(")"):
        reasons.append("Kiểm tra ngữ cảnh và điều kiện ở phần liền kề.")
    if DOSE.search(row.original):
        reasons.append("Có dấu hiệu liều hoặc đơn vị. Kiểm tra phạm vi tư vấn.")
    elif MEASURE.search(row.original):
        reasons.append("Kiểm tra số liệu trên trang gốc.")
    if re.search(r"thai kỳ|mang thai|cho con bú|trẻ sơ sinh|suy gan|suy thận",row.original,re.I):
        reasons.append("Có thông tin về nhóm người bệnh đặc biệt.")
    if row.topic in ("administration","contra"):
        reasons.append("Cần dược sĩ xác minh cách dùng hoặc chống chỉ định.")
    if row.legacy_id or row.topic not in ANSWER_TOPICS:
        verdict="REFERENCE_ONLY"
    elif reasons:
        verdict="NEEDS_DECISION"
    else:
        verdict="AI_REVIEWED"
        reasons.append("Đề mục nhất quán sau chuẩn hóa. Dược sĩ đọc lại trước khi ký.")
    return dict(verdict=verdict,reasons=reasons,evidence=json.dumps(evidence),suggestion=prepare(row,article.title))

def review_all(db):
    db.execute(text("SELECT pg_advisory_xact_lock(160041)"))
    pages=dict(db.execute(text("SELECT id,original FROM rag.drafts WHERE ref LIKE 'dtqg:%'")).all())
    articles={a.key:a for a in db.execute(text("SELECT * FROM rag.monographs")).mappings()}
    sections={(a.key,s["key"]):s for a in articles.values() for s in a.sections}
    bodies={key:clean(" ".join(pages[p["id"]][p["start"]:p["end"]] for p in s["spans"]))
            for key,s in sections.items()}
    model=TopicModel(articles,bodies)
    print("Sections:",len(bodies),flush=True)
    output=[]
    rows=db.execute(text("SELECT * FROM rag.review ORDER BY article,id")).mappings()
    for row in rows:
        key=(row.article,row.section)
        source=bodies[key]
        refs=[bodies[c["article"],c["section"]] for c in row.candidates]
        other=refs[0] if len(refs)==1 else None
        result=analyze(row,articles[row.article],sections[key],source,other,model.predict(row.article,row.original))
        fingerprint=sha256(json.dumps([row.ref,row.original,source,refs,result],sort_keys=True).encode()).hexdigest()
        output.append(dict(id=row.id,model=VERSION,fingerprint=fingerprint,**result))
        if len(output)%2500==0:
            print("Reviewed",len(output),flush=True)
    if not output:
        raise ValueError("No draft data loaded")
    db.execute(text("""
        INSERT INTO rag.ai_reviews(review_id,fingerprint,model,verdict,reasons,suggestion,evidence)
        VALUES (:id,:fingerprint,:model,:verdict,:reasons,:suggestion,CAST(:evidence AS jsonb))
        ON CONFLICT(review_id) DO UPDATE SET
            fingerprint=excluded.fingerprint,model=excluded.model,verdict=excluded.verdict,
            reasons=excluded.reasons,suggestion=excluded.suggestion,evidence=excluded.evidence,reviewed_at=now()
        WHERE rag.ai_reviews.fingerprint<>excluded.fingerprint OR rag.ai_reviews.model<>excluded.model
    """),output)
    print(Counter(r["verdict"] for r in output))


if __name__=="__main__":
    if os.getenv("DB_TARGET","local")!="local":
        raise RuntimeError("Local demo only")
    with engine.begin() as db:
        review_all(db)
