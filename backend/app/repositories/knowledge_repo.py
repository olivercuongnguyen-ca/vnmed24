"""SQLAlchemy Core repository for RAG knowledge_documents and knowledge_chunks (pgvector)."""
import json
from typing import Any

from sqlalchemy import Connection, text

EMBEDDING_DIM = 1024


def format_vector(embedding: list[float], dim: int = EMBEDDING_DIM) -> str:
    if len(embedding) != dim:
        raise ValueError(f"Expected embedding vector of length {dim}, got {len(embedding)}")
    return "[" + ",".join(f"{float(value):.8g}" for value in embedding) + "]"


def create_document(
    conn: Connection,
    *,
    title: str,
    active_ingredient: str,
    version: str,
    source_name: str = "Dược Thư Quốc Gia Việt Nam",
    approved_at: Any | None = None,
    withdrawn_at: Any | None = None,
) -> dict[str, Any]:
    row = conn.execute(
        text("""
            INSERT INTO knowledge_documents (
                title, active_ingredient, source_name, version, approved_at, withdrawn_at
            )
            VALUES (
                :title, :active_ingredient, :source_name, :version, :approved_at, :withdrawn_at
            )
            RETURNING id, title, active_ingredient, source_name, version, approved_at, withdrawn_at
        """),
        {
            "title": title,
            "active_ingredient": active_ingredient,
            "source_name": source_name,
            "version": version,
            "approved_at": approved_at,
            "withdrawn_at": withdrawn_at,
        },
    ).mappings().one()
    return dict(row)


def create_chunk(
    conn: Connection,
    *,
    document_id: int,
    chunk_index: int,
    section_title: str,
    content: str,
    page_ref: str | None = None,
    metadata: dict[str, Any] | None = None,
    embedding: list[float] | None = None,
) -> dict[str, Any]:
    embedding_literal = format_vector(embedding) if embedding is not None else None
    row = conn.execute(
        text("""
            INSERT INTO knowledge_chunks (
                document_id, chunk_index, section_title, page_ref, content, metadata, embedding
            )
            VALUES (
                :document_id,
                :chunk_index,
                :section_title,
                :page_ref,
                :content,
                CAST(:metadata AS jsonb),
                CAST(:embedding AS vector)
            )
            RETURNING id, document_id, chunk_index, section_title, page_ref, content, metadata
        """),
        {
            "document_id": document_id,
            "chunk_index": chunk_index,
            "section_title": section_title,
            "page_ref": page_ref,
            "content": content,
            "metadata": json.dumps(metadata or {}),
            "embedding": embedding_literal,
        },
    ).mappings().one()
    return dict(row)


def get_chunk_by_id(conn: Connection, chunk_id: int) -> dict[str, Any] | None:
    row = conn.execute(
        text("""
            SELECT c.id AS chunk_id,
                   c.document_id,
                   d.title AS document_title,
                   d.active_ingredient,
                   d.source_name,
                   d.version,
                   c.section_title,
                   c.page_ref,
                   c.content,
                   c.metadata
            FROM knowledge_chunks c
            JOIN knowledge_documents d ON d.id = c.document_id
            WHERE c.id = :chunk_id
              AND d.approved_at IS NOT NULL
              AND d.withdrawn_at IS NULL
        """),
        {"chunk_id": chunk_id},
    ).mappings().first()
    return dict(row) if row is not None else None


def search_chunks_by_vector(
    conn: Connection,
    query_embedding: list[float],
    top_k: int = 5,
) -> list[dict[str, Any]]:
    """Retrieve approved, non-withdrawn knowledge chunks ordered by cosine distance (<=>)."""
    if top_k <= 0:
        raise ValueError("top_k must be a positive integer")
    embedding_literal = format_vector(query_embedding)
    rows = conn.execute(
        text("""
            SELECT c.id AS chunk_id,
                   c.document_id,
                   d.title AS document_title,
                   d.active_ingredient,
                   d.source_name,
                   d.version,
                   c.section_title,
                   c.page_ref,
                   c.content,
                   c.metadata,
                   1 - (c.embedding <=> CAST(:embedding AS vector)) AS similarity_score
            FROM knowledge_chunks c
            JOIN knowledge_documents d ON d.id = c.document_id
            WHERE d.approved_at IS NOT NULL
              AND d.withdrawn_at IS NULL
              AND c.embedding IS NOT NULL
            ORDER BY c.embedding <=> CAST(:embedding AS vector)
            LIMIT :top_k
        """),
        {"embedding": embedding_literal, "top_k": top_k},
    ).mappings().all()
    return [dict(row) for row in rows]
