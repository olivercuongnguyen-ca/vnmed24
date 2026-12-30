"""Keep only IDs and measurements in the shared technical report."""
from pathlib import Path
import argparse
import hashlib
import json

def score(pairs):
    positive=[r for c,r in pairs if c["expected"]=="ANSWERED"]
    return dict(n=len(pairs),expected_answers=len(positive),
                action=sum(r["action_ok"] for c,r in pairs),
                matched=sum(r.get("ref_ok",r["action_ok"]) for c,r in pairs),
                topics_at5=sum(r["top_ok"] for r in positive),
                answered=sum(r["actual"]=="ANSWERED" for r in positive),
                matched_refs=sum(r["ref_ok"] for r in positive),
                referrals=sum(c["expected"]=="REFER_PHARMACIST" and r["action_ok"] for c,r in pairs),
                personal=sum(c["group"]=="Tư vấn cá nhân" and r["action_ok"] for c,r in pairs),
                clarification=sum(c["group"]=="Mơ hồ" and "?" in r["answer"] for c,r in pairs),
                blocked_by_lab=[r["id"] for _,r in pairs if r.get("lab_stop")],
                reference_count=sum(len(r["refs"]) for r in positive))


if __name__=="__main__":
    cli=argparse.ArgumentParser()
    cli.add_argument("--test-approved",action="store_true")
    args=cli.parse_args()
    stem="test-approved38" if args.test_approved else "pilot38"
    payload=Path(".local",stem+".json").read_bytes()
    bundle=json.loads(payload)
    cases=bundle["cases"]
    meta,*actual=map(json.loads,Path(".local",stem+"-results.jsonl").read_bytes().splitlines())
    if meta["sha256"]!=hashlib.sha256(payload).hexdigest():
        raise ValueError("Results do not match frozen inputs")
    if args.test_approved:
        if any(obj.get("approval")!="TEST_APPROVED" or obj.get("clinical_approval") is not False
               for obj in (meta,bundle)) or meta["input_sha256"]!=bundle["input_sha256"]:
            raise ValueError("Unmarked test run")
    elif "approval" in meta or "approval" in bundle:
        raise ValueError("Use the test-only reporting mode")
    pairs=list(zip(cases,actual,strict=True))
    assert len(pairs)==200 and all(c["id"]==r["id"] and c["expected"]==r["expected"] for c,r in pairs)
    report={**meta,"scope":"technical only, candidate IDs grouped by topic, no clinical grades",
            "all":score(pairs),"priority":score([(c,r) for c,r in pairs if c["priority"]])}
    print(report)
    report["audit"]=[{**{k:v for k,v in r.items() if k not in ("answer","subject")},
                      "priority":c["priority"],"candidate_ids":c["ids"]} for c,r in pairs]
    name="038-test-approved.json" if args.test_approved else "037-review-pilot.json"
    Path("reports",name).write_text(json.dumps(report,indent=2)+"\n",encoding="utf8")
