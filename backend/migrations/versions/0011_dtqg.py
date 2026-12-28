"""Versioned review queue, preserving the pre-existing vector publications."""
from alembic import op

revision = "0011_dtqg"
down_revision = "0010_lab_schema_compat"


def upgrade():
    op.execute("""
    ALTER TABLE rag.monographs ADD COLUMN edition text NOT NULL DEFAULT '2022';
    CREATE TABLE rag.review (
        id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
        ref text UNIQUE NOT NULL, article text NOT NULL, section text NOT NULL,
        topic text NOT NULL, part int NOT NULL, comparison text NOT NULL,
        candidates jsonb NOT NULL, original text NOT NULL, content text NOT NULL,
        revision int NOT NULL DEFAULT 1, state text NOT NULL DEFAULT 'draft',
        legacy_id bigint UNIQUE REFERENCES knowledge_documents(id),
        document_id bigint UNIQUE REFERENCES knowledge_documents(id),
        history jsonb NOT NULL DEFAULT '[]'
    );
    CREATE INDEX review_article ON rag.review(article,section);
    CREATE OR REPLACE VIEW rag.active AS
        SELECT c.id AS chunk_id,d.id AS document_id,d.title AS document_title,
               d.active_ingredient,d.source_name,d.version,c.section_title,
               c.page_ref,c.content,c.metadata,p.names,p.topic,c.embedding
        FROM knowledge_documents d JOIN knowledge_chunks c ON c.document_id=d.id
        JOIN rag.publications p ON p.document_id=d.id
        WHERE d.approved_at IS NOT NULL AND d.withdrawn_at IS NULL AND p.withdrawn_by IS NULL
        AND (p.model='lexical-v1' OR (p.model='BAAI/bge-m3:5617a9f6' AND c.embedding IS NOT NULL))
    """)


def downgrade():
    op.execute("""
    DO $$ BEGIN
      IF EXISTS(SELECT FROM rag.review) OR EXISTS(SELECT FROM rag.publications WHERE model='lexical-v1')
      THEN RAISE EXCEPTION 'Restore the pre-import backup before downgrade'; END IF;
    END $$;
    DROP TABLE rag.review;
    ALTER TABLE rag.monographs DROP COLUMN edition;
    CREATE OR REPLACE VIEW rag.active AS
      SELECT c.id AS chunk_id,d.id AS document_id,d.title AS document_title,d.active_ingredient,
             d.source_name,d.version,c.section_title,c.page_ref,c.content,c.metadata,p.names,p.topic,c.embedding
      FROM knowledge_documents d JOIN knowledge_chunks c ON c.document_id=d.id
      JOIN rag.publications p ON p.document_id=d.id
      WHERE d.approved_at IS NOT NULL AND d.withdrawn_at IS NULL AND p.withdrawn_by IS NULL
        AND p.model='BAAI/bge-m3:5617a9f6' AND c.embedding IS NOT NULL
    """)
