"""Score frozen development cases using ID labels or topic-level proxies, never answer text."""
import json
import sys
from statistics import mean
from sqlalchemy import text
from evaluate import cases
from app.services.ai import rag

# Independent fixture-to-KB keys. Not derived from retrieval results.
NAMES = dict(acetaminophen="PARACETAMOL", amoxicillin="AMOXICILIN", omeprazole="OMEPRAZOL",
             esomeprazole="ESOMEPRAZOL", cephalexin="CEFALEXIN", amlodipine="AMLODIPIN")


def metrics(group, side):
    scores = []
    for case in group:
        gold = set(case["gold"])
        top, ctx = case[side]["top"], case[side]["context"]
        assert len(top)<=5 and len(ctx)<=3
        scores.append((int(bool(gold.intersection(top[:1]))),
                       len(gold.intersection(top))/len(gold),
                       len(gold.intersection(ctx))/len(gold),
                       int(bool(ctx) and ctx[0] in gold),
                       len(gold.intersection(ctx))/max(1,len(ctx))))
    return dict(zip(["hit1","recall5","context3","first_context","precision3"],[round(mean(v)*100,2) for v in zip(*scores)]))


def main():
    before, after = json.load(sys.stdin)
    assert before["baseline"] and not after["baseline"]
    with rag.engine.connect() as db:
        assert db.engine.url.database == "retrieval35"
        stamp = db.scalar(text("SELECT captured_at FROM rag.snapshot")).isoformat()
        assert before["snapshot"] == after["snapshot"] == stamp
        rows = db.execute(text("SELECT chunk_id,active_ingredient,topic FROM rag.active")).all()
    index = {r.chunk_id:r for r in rows}
    results = []
    for c,old,new in zip(cases(),before["rows"],after["rows"],strict=True):
        assert c["id"]==old["id"]==new["id"]
        if "ids" in c:
            gold = c["ids"]
            group = "focus" if gold else "guard"
        elif c["negative"]:
            gold = []
            group = "order" if c["topic"] in ("usage","storage") else "refusal"
        else:
            drug = NAMES.get(c["drug"],c["drug"].upper())
            gold = sorted(r.chunk_id for r in rows if r.active_ingredient==drug and r.topic==c["topic"])
            group = "topic" if gold else "absent"
        for record in (old,new):
            record.pop("label",None)
            assert all(k in index for k in gold+record["top"]+record["context"])
        results.append(dict(id=c["id"],question=c["query"],group=group,gold=gold,before=old,after=new))
    report = dict(snapshot=stamp,size=len(rows),drugs=len(set(r.active_ingredient for r in rows)),
                  scores={},cases=results)
    for group in ("topic","focus","guard","order","refusal","absent"):
        subset = [case for case in results if case["group"]==group]
        stats = {"count":len(subset)}
        for side in ("before","after"):
            stats[side] = dict(with_context=sum(bool(c[side]["context"]) for c in subset))
            if group in ("topic","focus"):
                stats[side].update(metrics(subset,side))
                stats[side]["wrong_drug"] = sum(any(index[i].active_ingredient!=index[c["gold"][0]].active_ingredient
                                                    for i in c[side]["context"]) for c in subset)
        report["scores"][group]=stats
    print(json.dumps(report,ensure_ascii=True,indent=1))


if __name__=="__main__":
    main()
