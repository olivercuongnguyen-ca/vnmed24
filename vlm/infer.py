"""Raw predictions for synthetic local diagnostics. Never reads expected labels."""
import argparse
from contextlib import ExitStack
import time

from .common import entries, read, save, sha, review_digest
from .synthetic import PRIVATE, BASE
from .local import server, EXTRACT, LOCATE, MODEL, PROJECTOR

RESULTS = BASE / "results"
VERSION = sha((MODEL+PROJECTOR+LOCATE+EXTRACT+"b13689-v1").encode())


def run(limit=None, split="development"):
    rows=[r for r in entries(BASE) if r["split"]==split]
    if split=="evaluation":
        review=read(PRIVATE/"evaluation_review.json")
        if (not review.get("reviewer") or review.get("version")!=VERSION or review.get("approved") is not True
                or review.get("review_digest")!=review_digest(BASE,VERSION)):
            raise ValueError("Independent label review and model lock required")
    # Cover all scenarios in a short development sample before processing the rest.
    rows.sort(key=lambda r: (r["document"]%5,r["document"],r["page"]))
    with ExitStack() as models:
        processed=0
        for n,row in enumerate(rows[:limit],1):
            key=row["id"]
            path=RESULTS/"raw"/(key+".json")
            if path.exists():
                old=read(path)
                if old["version"]==VERSION and old["sha256"]==row["sha256"]:
                    if not any(err.endswith(":OSError") for err in old["errors"]):
                        continue
                    # Keep the failed attempt separate from the completed inference.
                    save(RESULTS/"transport_errors"/path.name,old)
            raw=(PRIVATE/"originals"/(key+".png")).read_bytes()
            if sha(raw)!=row["sha256"]:
                raise ValueError("Image changed")
            if processed%12==0:
                models.close()
                predict=models.enter_context(server())
            processed+=1
            record=dict(version=VERSION,sha256=row["sha256"],errors=[],seconds={})
            for field,prompt in [("locate",LOCATE),("extract",EXTRACT)]:
                start=time.monotonic()
                try:
                    record[field]=predict(raw,prompt)
                except (OSError, ValueError, KeyError, IndexError, TypeError) as e:
                    record["errors"].append(field+":"+type(e).__name__)
                record["seconds"][field]=round(time.monotonic()-start,3)
            save(path,record)
            if n%10==0:
                print(n,flush=True)


if __name__=="__main__":
    parser=argparse.ArgumentParser()
    parser.add_argument("--limit",type=int)
    parser.add_argument("--split",choices=["development","evaluation"],default="development")
    args=parser.parse_args()
    run(args.limit,args.split)
