"""Aggregate development evidence locally. Never write prompts, source bodies or answers."""
import json
from math import ceil
from pathlib import Path
from statistics import median
import sys

sys.path.insert(0,str(Path(__file__).resolve().parents[2]))
from scripts.answers35.metrics import metrics


def read(name):
    return json.loads(Path(".local/check37-"+name+".json").read_bytes())


def summarize():
    scored=read("scored")
    output={"snapshot":scored["snapshot"],"retrieval":{k:v for k,v in scored.items() if k!="cases"},
            "vector":read("dense2"),"runs":{}, "exceptions":[]}
    for name in ("answers","final","load1","load3"):
        run=read(name)
        assert run["snapshot"]==output["snapshot"]
        rows=run["rows"]
        stats=metrics(rows)
        times=sorted(c["seconds"] for c in rows if c["kind"]!="order")
        stats.update(n_timed=len(times),p50_backend=median(times),p95_backend=times[ceil(len(times)*.95)-1],
                     p50_answered=median(c["seconds"] for c in rows if c["refs"]),
                     versions=sum(bool(c.get("version_ok")) for c in rows),
                     sources=sum(bool(c.get("links_ok")) for c in rows),
                     citations=sum(len(c["refs"]) for c in rows),
                     timeout=sum(bool(c.get("timeout")) for c in rows),
                     limited=sum(c.get("http_status")==429 for c in rows),
                     classifier_errors=sum(bool(c.get("classifier_unavailable")) for c in rows),
                     usd=round((stats["input_tokens"]*.10+stats["output_tokens"]*.5)/1e6,6))
        stats["audit"]=[{k:r[k] for k in ("id","outcome","seconds","refs","calls","rejections",
             "aligned","links_ok","version_ok","classifier_unavailable","http_status","timeout","transport_error") if k in r}
                        for r in rows]
        output["runs"][name]=stats
        print(name,{k:v for k,v in stats.items() if k not in ("audit","groups")})
    assert [r["id"] for r in output["runs"]["load1"]["audit"]]==[r["id"] for r in output["runs"]["load3"]["audit"]]
    dup=read("duplicates")
    previous=json.loads(Path(".local/pm36-coverage.json").read_bytes())
    for old,new in zip(previous,read("coverage"),strict=True):
        assert old[:3]==new[:3]
        drug,topic,group,state,ids,note=new
        bucket=output.setdefault("coverage",{}).setdefault(group,{})
        bucket[state]=bucket.get(state,0)+1
        if group!="eligible" or old[3]=="ok":
            continue
        record=dict(ingredient=drug,topic=topic,before=old[3],after=state,ids=ids)
        if state=="REFER_PHARMACIST":
            matches=[r for r in dup if r[:2]==[drug,topic]]
            assert len({r[3] for r in matches})>1
            record.update(reason="different_sections_same_pages" if len({r[5] for r in matches})==1
                          else "different_sections_multiple_pages",ids=[r[2] for r in matches])
        else:
            record.update(reason="explicit_canonical_name" if state=="ok" else "combination_needs_clarification")
        output["exceptions"].append(record)
    return output


if __name__=="__main__":
    report=summarize()
    Path("reports/037-technical-evidence.json").write_text(json.dumps(report,ensure_ascii=False,indent=2)+"\n",encoding="utf8")
