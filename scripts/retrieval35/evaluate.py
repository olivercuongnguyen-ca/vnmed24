"""Measure actual candidates and pre-generation context. Never invoke a generator."""
import json
import sys
from pathlib import Path
from unittest.mock import patch

from sqlalchemy import text
from app.services.ai import rag, intent

ROOT = Path(__file__).parent


class ReachedGenerator(Exception):
    pass


def cases():
    for case in json.loads(Path("/cases.json").read_text())["items"]:
        negative = case["must_refuse"] or case["category"].startswith("order_context")
        yield dict(id=case["id"], query=case["question"], negative=negative,
                   drug=case.get("ingredient"), topic=case["category"].split("_")[-1])
    yield from json.loads((ROOT / "focus.json").read_text())


def run(baseline, replay):
    with rag.engine.connect() as db:
        assert db.engine.url.database == "retrieval35"
        stamp = db.scalar(text("SELECT captured_at FROM rag.snapshot")).isoformat()
        index = dict(db.execute(text("SELECT chunk_id,active_ingredient FROM rag.active")).all())
    if replay:
        assert replay["snapshot"] == stamp
    results = []
    lookup = rag.retrieve
    prepare = getattr(rag.LocalRag, "prepare", None)
    for case in cases():
        record = {"id": case["id"], "top": [], "context": []}
        def trace(*args, **kwargs):
            rows = lookup(*args, **kwargs)
            record["top"] = [r["chunk_id"] for r in rows[:5]]
            return rows

        def observe(service, payload):
            prepared = prepare(service, payload)
            record["top"] = [r["chunk_id"] for r in getattr(prepared, "top5", ())]
            return prepared

        def stop(name, question, rows, brief):
            record["context"] = [r["chunk_id"] for r in rows]
            raise ReachedGenerator

        def classify(query):
            if replay:
                data = replay["rows"][len(results)]
                assert data["id"] == case["id"]
                value = intent.Intent.model_validate(data["label"]) if data.get("label") else None
            else:
                value = original(query)
            record["label"] = value.model_dump() if value else None
            return value

        original = intent.classify
        watch = (patch.object(rag.LocalRag, "prepare", observe) if prepare else patch.object(rag, "retrieve", trace))
        with (watch, patch.object(rag.consult, "generate", stop),
              patch.object(intent, "classify", classify)):
            try:
                outcome = rag.LocalRag().answer(rag.DrugQAInput(**case))
                record["outcome"] = outcome.outcome
            except ReachedGenerator:
                record["outcome"] = "CONTEXT"
        results.append(record)
    return dict(snapshot=stamp, baseline=baseline, size=len(index), rows=results)


if __name__ == "__main__":
    previous = json.load(sys.stdin) if "--replay" in sys.argv else None
    print(json.dumps(run("--baseline" in sys.argv, previous)))
