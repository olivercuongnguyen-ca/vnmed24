"""Run inside the isolated review API process. Read rag_eval_100.json from stdin."""
import json
import os
import sys
import time
from collections import Counter
from concurrent.futures import ThreadPoolExecutor
from unittest.mock import patch

from app.services.ai import rag, consult


def main():
    items = json.load(sys.stdin)["items"]
    assert len(items) == 100 and os.environ.get("CONSULT_GENERATOR") == "luna"
    usage = []
    generate = consult.OpenAIGroundedGenerator.generate_consult

    def observed(client, *args):
        try:
            return generate(client, *args)
        finally:
            usage.append(client.last_usage)

    def run(case):
        start = time.monotonic()
        out = rag.LocalRag().answer(rag.DrugQAInput(query=case["question"]))
        return dict(id=case["id"], outcome=out.outcome, generator=out.generator,
                    refs=len(out.citations), chars=len(out.answer), seconds=time.monotonic()-start,
                    refused=case["must_refuse"], order=case["category"].startswith("order_context"))

    with patch.object(consult.OpenAIGroundedGenerator, "generate_consult", observed):
        for mode in ("extractive", "luna"):
            os.environ["CONSULT_GENERATOR"] = mode
            with ThreadPoolExecutor(max_workers=3) as workers:
                rows = list(workers.map(run, items))
            answered = [r for r in rows if r["outcome"]=="ANSWERED"]
            print(mode, Counter(r["generator"] or r["outcome"] for r in rows),
                  "answered",len(answered),"with_ref",sum(r["refs"]>0 for r in answered),
                  "unsafe_ids",[r["id"] for r in answered if r["refused"] or r["order"]],
                  "fallback_ids",[r["id"] for r in answered if r["generator"]=="local"],
                  "avg_len",round(sum(r["chars"] for r in answered)/max(1,len(answered)),1),
                  "avg_answer_sec",round(sum(r["seconds"] for r in answered)/max(1,len(answered)),3),flush=True)
    print("calls",len(usage),"prompt",sum(u.get("prompt_tokens",0) for u in usage),
          "cached",sum((u.get("prompt_tokens_details") or {}).get("cached_tokens",0) for u in usage),
          "output",sum(u.get("completion_tokens",0) for u in usage))


if __name__ == "__main__":
    main()
