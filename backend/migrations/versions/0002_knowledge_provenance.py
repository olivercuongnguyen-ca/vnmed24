"""Add provenance metadata columns to knowledge tables without touching 0001_foundation."""
from alembic import op

revision = "0002_knowledge_provenance"
down_revision = "0001_foundation"


def upgrade():
    op.execute("""
        ALTER TABLE knowledge_documents
            ADD COLUMN IF NOT EXISTS source_url text,
            ADD COLUMN IF NOT EXISTS license text,
            ADD COLUMN IF NOT EXISTS external_id text,
            ADD COLUMN IF NOT EXISTS effective_date text,
            ADD COLUMN IF NOT EXISTS language text NOT NULL DEFAULT 'vi'
    """)
    op.execute("""
        ALTER TABLE knowledge_chunks
            ADD COLUMN IF NOT EXISTS source_excerpt text,
            ADD COLUMN IF NOT EXISTS language_excerpt text
    """)


def downgrade():
    op.execute("""
        ALTER TABLE knowledge_chunks
            DROP COLUMN IF EXISTS language_excerpt,
            DROP COLUMN IF EXISTS source_excerpt
    """)
    op.execute("""
        ALTER TABLE knowledge_documents
            DROP COLUMN IF EXISTS language,
            DROP COLUMN IF EXISTS effective_date,
            DROP COLUMN IF EXISTS external_id,
            DROP COLUMN IF EXISTS license,
            DROP COLUMN IF EXISTS source_url
    """)
