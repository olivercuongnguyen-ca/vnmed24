"""Run inside the isolated review API process. Read rag_eval_100.json from stdin."""
import json
import os
import sys
import time
from collections import Counter
from concurrent.futures import ThreadPoolExecutor
from unittest.mock import patch

from app.services.ai import rag, consult, intent


def main():
    items = json.load(sys.stdin)["items"]
    assert len(items) == 100 and os.environ.get("CONSULT_GENERATOR") == "luna"
    usage = []
    timings = []
    classify = intent.classify

    def measure(query):
        start = time.monotonic()
        label = classify(query)
        timings.append((time.monotonic()-start, label is not None))
        return label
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

    with (patch.object(consult.OpenAIGroundedGenerator, "generate_consult", observed),
          patch.object(intent, "classify", measure), ThreadPoolExecutor(max_workers=3) as workers):
        rows = list(workers.map(run, items))
    answered = [r for r in rows if r["outcome"]=="ANSWERED"]
    assert all(r["generator"]=="luna" and r["refs"] for r in answered)
    print("luna", Counter(r["generator"] or r["outcome"] for r in rows),
          "answered",len(answered),"with_ref",sum(r["refs"]>0 for r in answered),
          "review_ids",[r["id"] for r in answered if r["refused"] or r["order"]],
          "avg_len",round(sum(r["chars"] for r in answered)/max(1,len(answered)),1),
          "avg_answer_sec",round(sum(r["seconds"] for r in answered)/max(1,len(answered)),3),flush=True)
    print("intent_calls",len(timings),"classified",sum(ok for _,ok in timings),
          "avg_intent_sec",round(sum(t for t,_ in timings)/max(1,len(timings)),3))
    print("calls",len(usage),"prompt",sum(u.get("prompt_tokens",0) for u in usage),
          "cached",sum((u.get("prompt_tokens_details") or {}).get("cached_tokens",0) for u in usage),
          "output",sum(u.get("completion_tokens",0) for u in usage))


if __name__ == "__main__":
    main()
