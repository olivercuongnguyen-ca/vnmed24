"""Keep local OCR and label drafts separate from approved answer chunks."""
from alembic import op

revision = "0006_reviewed_rag"
down_revision = "0005_image_review"
branch_labels = None
depends_on = None


def upgrade():
    op.execute("""
        CREATE SCHEMA rag;
        CREATE TABLE rag.drafts (
            id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
            ref text NOT NULL UNIQUE, source_name text NOT NULL, version text NOT NULL,
            page_ref text NOT NULL, original text NOT NULL, search_key text NOT NULL,
            heading text NOT NULL DEFAULT '', source_url text, volume int, page_no int,
            fingerprint text, CHECK (volume IS NULL OR volume IN (1,2))
        );
        CREATE TABLE rag.publications (
            document_id bigint PRIMARY KEY REFERENCES knowledge_documents ON DELETE CASCADE,
            draft_id bigint NOT NULL REFERENCES rag.drafts,
            reviewer_id bigint NOT NULL REFERENCES users,
            withdrawn_by bigint REFERENCES users, names text[] NOT NULL,
            topic text NOT NULL, model text NOT NULL
        );
        CREATE VIEW rag.active AS
            SELECT c.id AS chunk_id, d.id AS document_id, d.title AS document_title,
                   d.active_ingredient, d.source_name, d.version, c.section_title,
                   c.page_ref, c.content, c.metadata, p.names, p.topic, c.embedding
            FROM knowledge_chunks c JOIN knowledge_documents d ON d.id=c.document_id
            JOIN rag.publications p ON p.document_id=d.id
            WHERE d.approved_at IS NOT NULL AND d.withdrawn_at IS NULL
              AND p.withdrawn_by IS NULL AND p.model='BAAI/bge-m3:5617a9f6'
              AND c.embedding IS NOT NULL;
    """)


def downgrade():
    op.execute("LOCK TABLE rag.drafts, rag.publications IN ACCESS EXCLUSIVE MODE")
    if op.get_bind().exec_driver_sql("SELECT EXISTS (SELECT 1 FROM rag.drafts)").scalar_one():
        raise RuntimeError("Review material exists. Refusing to remove it.")
    op.execute("DROP VIEW rag.active; DROP TABLE rag.publications, rag.drafts; DROP SCHEMA rag")
