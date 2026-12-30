"""Phase 2 only. Compare ranks on the same active, exportable drug/topic pools. No online writes."""
import json
from pathlib import Path
from statistics import mean
import subprocess
import sys
import time

sys.path.insert(0,str(Path(__file__).resolve().parents[2]))
from worker.model import encoder


def compare():
    scores=json.loads(Path(".local/check37-scored.json").read_bytes())
    questions={r["id"]:r for r in json.loads(Path("scripts/retrieval35/focus.json").read_bytes())}
    cases=[r for r in scores["cases"] if r["group"]=="focus"]
    assert len(cases)==16
    ids={i for c in cases for i in c["new"]["top"]}
    # Restrict the input before embedding. No access to live demo or reviewer records.
    sql="""SELECT json_agg(json_build_array(a.chunk_id,a.active_ingredient,a.topic,a.content))
        FROM rag.active a WHERE a.metadata->>'external_allowed'='true'
        AND (a.active_ingredient,a.topic) IN
        (SELECT active_ingredient,topic FROM rag.active WHERE chunk_id IN (%s))
        AND (SELECT captured_at FROM rag.snapshot)='%s'"""%(
            ",".join(str(int(i)) for i in ids),scores["snapshot"])
    raw=subprocess.check_output(["docker","exec","vnmed24-check37-db-1","psql","-X","-U","vnmed24",
                                 "-d","retrieval35","-Atc",sql])
    chunks={r[0]:r[1:] for r in json.loads(raw)}
    assert ids<=chunks.keys()
    model=encoder()
    start=time.perf_counter()
    vectors={}
    order=sorted(chunks,key=lambda i:len(chunks[i][-1]))
    for pos in range(0,len(order),4):
        batch=order[pos:pos+4]
        vectors.update(zip(batch,model.embed_batch([chunks[i][-1] for i in batch])))
    index_secs=time.perf_counter()-start
    result=[]
    for c in cases:
        baseline=c["new"]["top"]
        targets={tuple(chunks[i][:2]) for i in baseline}
        pool=[i for i,v in chunks.items() if tuple(v[:2]) in targets]
        start=time.perf_counter()
        query=model.embed_batch([questions[c["id"]]["query"]])[0]
        ranking=sorted(pool,key=lambda i:(-float(query@vectors[i]),i))
        reranked=[i for i in ranking if i in baseline]
        assert set(reranked)==set(baseline)
        result.append(dict(id=c["id"],gold=c["gold"],baseline=baseline,dense=ranking[:5],rerank=reranked,
                           seconds=round(time.perf_counter()-start,4),pool=len(pool)))
    def score(k):
        return {"hit1":mean(c[k][0] in c["gold"] for c in result),
                "recall5":mean(len(set(c["gold"])&set(c[k]))/len(c["gold"]) for c in result)}
    print(json.dumps(dict(rows=result,documents=len(chunks),index_seconds=round(index_secs,2),
                          baseline=score("baseline"),dense=score("dense"),rerank=score("rerank"))))


if __name__=="__main__":
    compare()
