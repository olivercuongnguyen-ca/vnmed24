"""Add Hybrid RAG indexes, optional embeddings table, and privacy-safe audit logs."""
from alembic import op

revision = "0003_hybrid_rag_indexes"
down_revision = "0002_knowledge_provenance"


def upgrade():
    # Try enabling pgvector extension gracefully where available (Supabase / Postgres with pgvector).
    op.execute("""
        DO $$
        BEGIN
            CREATE EXTENSION IF NOT EXISTS vector;
        EXCEPTION
            WHEN undefined_file OR feature_not_supported OR insufficient_privilege THEN
                RAISE NOTICE 'pgvector extension unavailable; falling back to float8[] embeddings table';
        END $$;
    """)

    op.execute("""
        CREATE TABLE IF NOT EXISTS knowledge_embeddings (
            id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
            created_at timestamptz NOT NULL DEFAULT now(),
            chunk_id bigint NOT NULL REFERENCES knowledge_chunks(id) ON DELETE CASCADE,
            model_name text NOT NULL,
            dimensions integer NOT NULL CHECK (dimensions > 0),
            embedding_json jsonb NOT NULL,
            UNIQUE (chunk_id, model_name)
        )
    """)

    # Full-text search indexes for Vietnamese/English drug names and excerpts.
    op.execute("""
        DO $$
        DECLARE
            has_body boolean;
            has_excerpt boolean;
        BEGIN
            SELECT EXISTS (SELECT 1 FROM information_schema.columns
                WHERE table_schema = current_schema() AND table_name = 'knowledge_chunks' AND column_name = 'body'),
                   EXISTS (SELECT 1 FROM information_schema.columns
                WHERE table_schema = current_schema() AND table_name = 'knowledge_chunks' AND column_name = 'source_excerpt')
            INTO has_body, has_excerpt;
            IF has_body AND has_excerpt THEN
                CREATE INDEX IF NOT EXISTS idx_knowledge_chunks_fts
                ON knowledge_chunks USING gin (to_tsvector('simple', coalesce(body, '') || ' ' || coalesce(source_excerpt, '')));
            ELSIF has_body THEN
                CREATE INDEX IF NOT EXISTS idx_knowledge_chunks_fts
                ON knowledge_chunks USING gin (to_tsvector('simple', coalesce(body, '')));
            ELSIF EXISTS (SELECT 1 FROM information_schema.columns
                WHERE table_schema = current_schema() AND table_name = 'knowledge_chunks' AND column_name = 'content') THEN
                CREATE INDEX IF NOT EXISTS idx_knowledge_chunks_fts
                ON knowledge_chunks USING gin (to_tsvector('simple', coalesce(content, '')));
            ELSE
                RAISE EXCEPTION 'knowledge_chunks has no body or content column';
            END IF;
        END $$;
    """)
    op.execute("""
        DO $$
        BEGIN
            IF EXISTS (SELECT 1 FROM information_schema.columns
                WHERE table_schema = current_schema() AND table_name = 'medicines' AND column_name = 'name') THEN
                CREATE INDEX IF NOT EXISTS idx_medicines_fts ON medicines
                USING gin (to_tsvector('simple', coalesce(code, '') || ' ' || coalesce(name, '') || ' ' || coalesce(strength, '')));
            ELSIF EXISTS (SELECT 1 FROM information_schema.columns
                WHERE table_schema = current_schema() AND table_name = 'medicines' AND column_name = 'brand_name') THEN
                CREATE INDEX IF NOT EXISTS idx_medicines_fts ON medicines
                USING gin (to_tsvector('simple', coalesce(code, '') || ' ' || coalesce(brand_name, '')));
            ELSE
                RAISE EXCEPTION 'medicines has no name or brand_name column';
            END IF;
        END $$;
    """)

    # Privacy-safe RAG audit logs (no raw question text, images, tokens, or patient IDs).
    op.execute("""
        CREATE TABLE IF NOT EXISTS rag_audit_logs (
            id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
            created_at timestamptz NOT NULL DEFAULT now(),
            request_id text NOT NULL,
            mode text NOT NULL CHECK (mode IN ('GENERAL_QUERY', 'VERIFIED_PRESCRIPTION')),
            status text NOT NULL CHECK (status IN ('ANSWERED', 'NEED_CLARIFICATION', 'REFUSED', 'ERROR')),
            reason_code text,
            rag_version text NOT NULL,
            knowledge_base_version text NOT NULL,
            processing_time_ms integer NOT NULL CHECK (processing_time_ms >= 0)
        )
    """)
    op.execute("CREATE INDEX IF NOT EXISTS idx_rag_audit_logs_request_id ON rag_audit_logs(request_id)")


def downgrade():
    op.execute("DROP TABLE IF EXISTS rag_audit_logs")
    op.execute("DROP INDEX IF EXISTS idx_medicines_fts")
    op.execute("DROP INDEX IF EXISTS idx_knowledge_chunks_fts")
    op.execute("DROP TABLE IF EXISTS knowledge_embeddings")

