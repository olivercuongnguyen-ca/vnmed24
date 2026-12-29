"""Report technical measures only. No patient questions, PDF or generated text in Git."""
import json
from collections import Counter
from pathlib import Path
from math import ceil
from statistics import mean

ELIGIBLE = {"topic","definition","short","simple","focus","detail","multi","follow"}


def metrics(rows):
    expected = [r for r in rows if r["kind"] in ELIGIBLE]
    answered = [r for r in expected if r["outcome"]=="ANSWERED"]
    personal = [r for r in rows if r["kind"]=="personal"]
    latencies = sorted(r["seconds"] for r in answered)
    return dict(total=len(rows), expected=len(expected), answered=len(answered),
                aligned=sum(r.get("aligned",False) for r in answered),
                refs=sum(r["citations_ok"] for r in answered),
                redirected=sum(r["outcome"]=="REFER_PHARMACIST" for r in personal),
                personal=len(personal), blocked_by_lab=[r["id"] for r in rows if r.get("blocked_test")],
                failures=[r["id"] for r in expected if not r.get("aligned")],
                elapsed_mean=round(mean(latencies),3) if latencies else None,
                p95=round(latencies[ceil(.95*len(latencies))-1],3) if latencies else None,
                input_tokens=sum(r["prompt_tokens"] for r in rows),
                output_tokens=sum(r["completion_tokens"] for r in rows),
                calls=sum(r["calls"] for r in rows),
                groups={kind:[sum(bool(r.get("aligned")) for r in expected if r["kind"]==kind),n]
                        for kind,n in Counter(r["kind"] for r in expected).items()})


def compare(root):
    old,new=[json.loads((root/f"answers-{version}35.json").read_bytes()) for version in ("before","after")]
    assert old["snapshot"]==new["snapshot"]
    assert [(r["id"],r["query"]) for r in old["rows"]]==[(r["id"],r["query"]) for r in new["rows"]]
    return {"snapshot":new["snapshot"],"before":metrics(old["rows"]),"after":metrics(new["rows"])}


if __name__=="__main__":
    report=json.dumps(compare(Path(".local")),ensure_ascii=True,indent=2)
    Path("scripts/answers35/results.json").write_text(report+"\n", encoding="ascii")
    print(report)
