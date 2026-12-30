"""Synthetic evaluation. P5_BGE=1 requires the local worker, otherwise force fallback."""
import json
import os
import re
from pathlib import Path
from types import SimpleNamespace
from uuid import uuid4

import pytest
from sqlalchemy import event, text

from app.api.v1 import knowledge
from app.core.db import engine
from app.seed_demo import seed
from app.services.ai import rag

CASES = json.loads(Path(__file__).with_name("fixtures").joinpath("rag_eval.json").read_text("utf8"))
LIVE = os.getenv("P5_BGE") == "1"
TOPICS = dict(use="usage", admin="administration", warn="warnings", contra="contra",
              store="storage", effects="effects")


def offline(_):
    raise OSError("worker unavailable")


@pytest.fixture(scope="module")
def corpus():
    with engine.connect() as db:
        if engine.url.database != "vnmed24_test" or db.scalar(text("SELECT current_database()")) != "vnmed24_test":
            pytest.fail("P5 requires vnmed24_test")
    seed()
    source = "P5-" + uuid4().hex
    with engine.begin() as db:
        staff = SimpleNamespace(id=db.scalar(text("SELECT id FROM users WHERE username='pharmacist'")))
        draft = db.scalar(text("""
            INSERT INTO rag.drafts(ref,source_name,version,page_ref,original,search_key)
            VALUES (:name,:name,'test','P5','Mẫu Nháp bảo quản RAW_ONLY','mau nhap') RETURNING id
        """), {"name": source})
    chunks = {}

    def add(key, name, topic="storage", extra=""):
        data = knowledge.Publication(
            ingredient=name, names=["Mẫu Lam"] if name == "Paracetamol" else [],
            content=("Paracetamol là thuốc mẫu trong bộ kiểm thử." if key == "use"
                     else f"Mẫu giả lập [{key}] {extra}".strip()), topic=topic, verified=True)
        doc = knowledge.publish(draft, data, staff)["document_id"]
        with engine.connect() as db:
            row = db.execute(text("""
                SELECT chunk_id,content,vector_dims(embedding) AS dim FROM rag.active WHERE document_id=:id
            """), {"id": doc}).one()
        assert row.dim is None
        chunks[row.chunk_id] = (key, row.content)
        return doc

    try:
        with pytest.MonkeyPatch.context() as patch:
            patch.setenv("RAG_SUMMARY", "off")
            if not LIVE:
                patch.setattr(rag, "embed", lambda _: [1.0] + [0.0] * 1023)
            for key, topic in TOPICS.items():
                add(key, "Paracetamol", topic)
            add("red", "Mẫu Đỏ")
            add("box", "Mẫu Tím", extra="bảo quản hộp giấy")
            add("cold", "Mẫu Tím", extra="bảo quản kho lạnh")
            knowledge.withdraw(add("gone", "Mẫu Rút"), staff)
            if not LIVE:
                patch.setattr(rag, "embed", offline)
            yield chunks
    finally:
        with engine.begin() as db:
            db.execute(text("DELETE FROM knowledge_documents WHERE source_name=:name"), {"name": source})
            db.execute(text("DELETE FROM rag.drafts WHERE id=:id"), {"id": draft})


@pytest.mark.parametrize("case", CASES, ids=lambda case: case["id"])
def test_rag_case(case, corpus, monkeypatch):
    rows = []
    sql = []
    retrieve = rag.retrieve

    def observe(*args, **kwargs):
        hits = retrieve(*args, **kwargs)
        rows.extend(hits)
        return hits

    def record(conn, cursor, statement, params, context, many):
        sql.append(statement.lower())

    monkeypatch.setattr(rag, "retrieve", observe)
    event.listen(engine, "before_cursor_execute", record)
    try:
        result = rag.LocalRag().answer(rag.DrugQAInput(query=case["query"]))
    finally:
        event.remove(engine, "before_cursor_execute", record)
    for statement in sql:
        assert statement.strip().startswith(("select ", "with "))
        assert set(re.findall(r"\b(?:from|join)\s+([\w.]+)", statement)) <= {"rag.active", "hits", "ranked"}
    ranked = [corpus[row["chunk_id"]][0] for row in rows]
    actual = [corpus[c.chunk_id][0] for c in result.citations]
    print(case["id"], case["outcome"], case["refs"], "=>", result.outcome, actual, "rank", ranked)
    assert result.outcome == case["outcome"]
    assert sorted(actual) == sorted(case["refs"])
    assert "RAW_ONLY" not in result.answer and "gone" not in ranked
    for key, content in corpus.values():
        assert (content in result.answer) == (key in actual)
    for i, citation in enumerate(result.citations, 1):
        assert citation.page_ref == "P5"
        if case.get("definition"):
            # Definitions use a single sentence and the separate citation card.
            assert result.topic == "definition"
            assert result.answer == corpus[citation.chunk_id][1]
        else:
            assert f"[{i}]\n{corpus[citation.chunk_id][1]}" in result.answer
    if "contains" in case:
        assert case["contains"] in result.answer
    for row in rows:
        assert row["cosine"] is None
    if len(actual) == 1:
        assert ranked[0] == case["refs"][0]
    if "first" in case:
        assert set(ranked) == {"cold", "box"}
        assert ranked[0] == case["first"]


@pytest.mark.skipif(not LIVE, reason="Requires real BGE-M3 cosine scores")
@pytest.mark.parametrize("phrase,expected", [("nhiệt độ thấp", "cold"), ("bao bì carton", "box")])
def test_dense_ranking(corpus, phrase, expected):
    # Evaluate cosine alone, independently of lexical ties and the final RRF order.
    rows = rag.retrieve("Mẫu Tím bảo quản " + phrase, "Mẫu Tím", ["storage"], ["mau tim"])
    # Optional model diagnostic, independent of lexical-only publishing and retrieval.
    from math import hypot
    query = rag.embed("Mẫu Tím bảo quản " + phrase)
    scores = {}
    for row in rows:
        vector = rag.embed(row["content"])
        scores[corpus[row["chunk_id"]][0]] = sum(x*y for x,y in zip(query,vector))/(hypot(*query)*hypot(*vector))
    print(phrase, expected, scores)
    assert set(scores) == {"cold", "box"}
    assert all(score is not None for score in scores.values())
    assert scores[expected] > min(scores.values())
