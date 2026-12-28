"""Review-only offsets into existing internal OCR drafts."""
from alembic import op

revision = "0007_monographs"
down_revision = "0006_reviewed_rag"
branch_labels = None
depends_on = None


def upgrade():
    op.execute("""
        CREATE TABLE rag.monographs (
            key text PRIMARY KEY, title text NOT NULL, inn text NOT NULL,
            volume int NOT NULL CHECK (volume IN (1,2)),
            first_page int NOT NULL, last_page int NOT NULL CHECK (last_page>=first_page),
            search_key text NOT NULL, flags text[] NOT NULL, topics text[] NOT NULL,
            sections jsonb NOT NULL CHECK (jsonb_array_length(sections)>0)
        )
    """)


def downgrade():
    # Derived only. Publication source spans are snapshotted with the approved chunk.
    op.execute("DROP TABLE rag.monographs")
