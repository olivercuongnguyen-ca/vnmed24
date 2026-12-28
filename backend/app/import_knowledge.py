"""Idempotent importer for draft RAG drug catalog into PostgreSQL.

Never sets reviewer_id or approved_at (complies with BR-05).
Existing medicines/documents are never overwritten.
"""
from __future__ import annotations

import argparse
import json
from pathlib import Path

from sqlalchemy import text

from app.core.db import engine


def import_catalog(catalog_path: Path, source_label: str = "knowledge/processed/rag_catalog_draft.json", *, items=None) -> dict:
    if items is None:
        items = json.loads(catalog_path.read_text(encoding="utf-8")).get("items", [])
    stats = {"items_seen": len(items), "documents_inserted": 0, "chunks_inserted": 0}

    with engine.begin() as db:
        for item in items:
            if item.get("status") != "draft":
                raise ValueError(f"Refusing to auto-import non-draft entry: {item.get('code')}")

            db.execute(
                text("""
                    INSERT INTO medicines(code, name, strength, form, unit)
                    VALUES (:code, :name, :strength, :form, :unit)
                    ON CONFLICT (code) DO NOTHING
                """),
                {
                    "code": item["code"],
                    "name": item["name"],
                    "strength": item["strength"],
                    "form": item["form"],
                    "unit": item["unit"],
                },
            )

            primary_source = (item.get("sources") or [{}])[0]
            doc_id = db.scalar(
                text("""
                    INSERT INTO knowledge_documents(
                        medicine_id, title, source, version,
                        source_url, license, external_id, effective_date, language
                    )
                    SELECT
                        id, :title, :source, :version,
                        :source_url, :license, :external_id, :effective_date, :language
                    FROM medicines WHERE code = :code
                    ON CONFLICT (medicine_id, source, version) DO NOTHING
                    RETURNING id
                """),
                {
                    "code": item["code"],
                    "title": item["title"],
                    "source": source_label,
                    "version": item["version"],
                    "source_url": primary_source.get("source_url"),
                    "license": primary_source.get("license"),
                    "external_id": primary_source.get("external_id"),
                    "effective_date": primary_source.get("effective_date"),
                    "language": item.get("language", "vi+en"),
                },
            )
            if doc_id is not None:
                if item.get("normalized_ingredient"):
                    db.execute(text("UPDATE knowledge_documents SET normalized_ingredient=:i WHERE id=:id"),
                               dict(i=item["normalized_ingredient"],id=doc_id))
                stats["documents_inserted"] += 1
                for topic, sec in item.get("sections", {}).items():
                    if isinstance(sec, dict):
                        body = sec.get("body_vi") or ""
                        excerpt = sec.get("source_excerpt") or None
                        lang_excerpt = sec.get("language_excerpt") or None
                    else:
                        body = str(sec)
                        excerpt = None
                        lang_excerpt = None
                    db.execute(
                        text("""
                            INSERT INTO knowledge_chunks(
                                document_id, topic, body, source_excerpt, language_excerpt
                            )
                            VALUES (:doc_id, :topic, :body, :source_excerpt, :language_excerpt)
                            ON CONFLICT (document_id, topic) DO NOTHING
                        """),
                        {
                            "doc_id": doc_id,
                            "topic": topic,
                            "body": body,
                            "source_excerpt": excerpt,
                            "language_excerpt": lang_excerpt,
                        },
                    )
                    stats["chunks_inserted"] += 1

    return stats


def main():
    parser = argparse.ArgumentParser(description="Import draft RAG catalog into PostgreSQL (BR-05 safe).")
    parser.add_argument(
        "--catalog",
        default="knowledge/processed/rag_catalog_draft.json",
        help="Path to rag_catalog_draft.json",
    )
    args = parser.parse_args()
    stats = import_catalog(Path(args.catalog))
    print(json.dumps(stats, ensure_ascii=False))


if __name__ == "__main__":
    main()
