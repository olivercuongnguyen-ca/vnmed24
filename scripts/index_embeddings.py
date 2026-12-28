"""Offline embedding indexer for approved knowledge chunks using BAAI/bge-m3 (MIT).

Requires optional package `sentence-transformers`. Never indexes unapproved/withdrawn docs (BR-05).
"""
from __future__ import annotations

import argparse
import json
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / "backend"))

from sqlalchemy import text  # noqa: E402

from app.core.db import engine  # noqa: E402


def index_embeddings(model_name: str = "BAAI/bge-m3", batch_size: int = 16) -> dict:
    from sentence_transformers import SentenceTransformer  # type: ignore

    with engine.connect() as db:
        rows = db.execute(
            text("""
                SELECT c.id AS chunk_id, m.name, m.strength, c.topic,
                       coalesce(c.body, '') AS body,
                       coalesce(c.source_excerpt, '') AS source_excerpt
                FROM knowledge_chunks c
                JOIN knowledge_documents d ON d.id = c.document_id
                JOIN medicines m ON m.id = d.medicine_id
                WHERE d.approved_at IS NOT NULL AND d.withdrawn_at IS NULL
                ORDER BY c.id
            """)
        ).mappings().all()

    if not rows:
        return {"model": model_name, "indexed": 0, "note": "No approved chunks found (BR-05)"}

    model = SentenceTransformer(model_name)
    texts = [
        f"{r['name']} {r['strength']} [{r['topic']}] {r['body']} {r['source_excerpt']}".strip()
        for r in rows
    ]
    vecs = model.encode(texts, batch_size=batch_size, normalize_embeddings=True)

    with engine.begin() as db:
        for r, v in zip(rows, vecs):
            vec_list = [float(x) for x in v]
            db.execute(
                text("""
                    INSERT INTO knowledge_embeddings(chunk_id, model_name, dimensions, embedding_json)
                    VALUES (:chunk_id, :model_name, :dims, cast(:emb AS jsonb))
                    ON CONFLICT (chunk_id, model_name) DO UPDATE
                    SET embedding_json = EXCLUDED.embedding_json,
                        dimensions = EXCLUDED.dimensions
                """),
                {
                    "chunk_id": r["chunk_id"],
                    "model_name": model_name,
                    "dims": len(vec_list),
                    "emb": json.dumps(vec_list),
                },
            )
    return {"model": model_name, "indexed": len(rows)}


def main():
    parser = argparse.ArgumentParser(description="Compute & store embeddings for approved chunks.")
    parser.add_argument("--model", default="BAAI/bge-m3")
    parser.add_argument("--batch-size", type=int, default=16)
    args = parser.parse_args()
    print(json.dumps(index_embeddings(args.model, args.batch_size), ensure_ascii=False))


if __name__ == "__main__":
    main()
