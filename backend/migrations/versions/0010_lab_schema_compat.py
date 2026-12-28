"""Add compatibility columns used by the integrated Lab seed and API."""
from alembic import op

revision = "0010_lab_schema_compat"
down_revision = "0009_merge_ai_orders"
branch_labels = None
depends_on = None


def upgrade():
    op.execute("""
        ALTER TABLE users ADD COLUMN IF NOT EXISTS email text;
        CREATE UNIQUE INDEX IF NOT EXISTS ux_users_email
            ON users(email) WHERE email IS NOT NULL;
        ALTER TABLE medicines ADD COLUMN IF NOT EXISTS name text,
            ADD COLUMN IF NOT EXISTS strength text,
            ADD COLUMN IF NOT EXISTS form text,
            ADD COLUMN IF NOT EXISTS unit text;
        ALTER TABLE knowledge_documents ADD COLUMN IF NOT EXISTS medicine_id bigint REFERENCES medicines,
            ADD COLUMN IF NOT EXISTS source text;
        CREATE UNIQUE INDEX IF NOT EXISTS ux_knowledge_documents_medicine_source_version
            ON knowledge_documents(medicine_id, source, version)
            WHERE medicine_id IS NOT NULL AND source IS NOT NULL;
        ALTER TABLE knowledge_chunks ADD COLUMN IF NOT EXISTS topic text,
            ADD COLUMN IF NOT EXISTS body text;
    """)


def downgrade():
    # Keep compatibility data and columns when reverting application code.
    pass
