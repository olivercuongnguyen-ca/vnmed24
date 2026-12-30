"""Local deterministic coverage and typo ranking. No question or evidence leaves the lab."""
from collections import Counter
from itertools import product
import json
import os
import re
from sqlalchemy import text
from app.services.ai import rag,retrieval
from app.dav import fold

assert rag.engine.url.database=="retrieval35"
os.environ["CONSULT_INTENT"]="off"
re._MAXCACHE=8192
with rag.engine.connect() as db:
    assert db.scalar(text("show transaction_read_only"))=="on"
    labels=db.execute(text("SELECT DISTINCT active_ingredient,names FROM rag.active")).all()
    drugs=db.scalars(text("""select active_ingredient from rag.active
        where metadata->>'external_allowed'='true'
        group by 1 having count(distinct topic)=6 and count(*)=6
        and active_ingredient ~ '^[A-Z]{7,}$' order by 1 limit 10""")).all()
assert len(drugs)==10
prompts={
    "definition":["giới thiệu X","X là gì","X la thuoc gi","bạn biết gì về X"],
    "usage":["công dụng X","X dùng để làm gì","chi dinh X","X chữa gì"],
    "administration":["cách dùng X","X dùng đường nào","hdsd X","X cách sử dụng"],
    "contra":["chống chỉ định X","X chống chỉnh định","chong chi dinh cua X","X không được sử dụng khi nào"],
    "effects":["ADR của X","X tác dụng không mong muốn","phản ứng bất lợi X","X tác dụng phụ","X phản ứng có hại","X tac dung ngoai y muon"],
    "storage":["bảo quản X","X cất giữ thế nào","X lưu trữ","X bao quan ra sao"],
    "warnings":["lưu ý khi dùng X","X cần thận trọng gì","canh bao X","X khuyến nghị gì"]}
service=rag.LocalRag()
stats=Counter()
failed=[]
def check(q,topic,drug,**kwargs):
    plan=service.prepare(rag.DrugQAInput(query=q,**kwargs))
    ok=isinstance(plan,rag.Prepared) and plan.ingredient==drug and (
        plan.brief if topic=="definition" else not plan.brief and plan.topics==[topic])
    if not ok:failed.append((q,topic,drug,getattr(plan,"topics",None)))
    return int(ok)

for name in drugs:
    for topic,variants in prompts.items():
        for phrase in variants:
            stats["intent_n"]+=1
            stats["intent_correct"]+=check(phrase.replace("X",name),topic,name)
    for q,topic in [("tác dụng không mong muốn","effects"),("chống chỉ định","contra"),
                    ("ADR","effects"),("cất ở đâu","storage"),("cách dùng","administration")]:
        stats["dialog_n"]+=1
        first=service.prepare(rag.DrugQAInput(query=q))
        if getattr(first,"intent",None)==topic:
            stats["dialog_correct"]+=check(name,topic,name,pending_topic=first.intent)
        else:failed.append((q,topic,name,"missing pending topic"))

for name in sorted(set(label for label,_ in labels)):
    key=fold(name)
    if len(key)<5:continue
    i=next(j for j in range(1,len(key)-1) if key[j]!=key[j+1])
    variants=[key[:i]+key[i+1:],key[:i]+"z"+key[i:],key[:i]+("x" if key[i]!="x" else "y")+key[i+1:],
              key[:i]+key[i+1]+key[i]+key[i+2:],key[:i]+" "+key[i:]]
    for typo in variants:
        stats["typo_n"]+=1
        choices=retrieval.suggest_name(typo,labels)
        stats["typo_hit"]+=int(any(v["ingredient"]==name for v in choices))
print(json.dumps(dict(stats=stats,failed=failed),ensure_ascii=True))
