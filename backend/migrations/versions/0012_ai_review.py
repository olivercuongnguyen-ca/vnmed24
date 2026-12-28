"""Store machine annotations separately from pharmacist decisions."""
from alembic import op

revision = "0012_ai_review"
down_revision = "0011_dtqg"


def upgrade():
    op.execute("""
        CREATE TABLE rag.ai_reviews(
            review_id bigint PRIMARY KEY REFERENCES rag.review(id) ON DELETE CASCADE,
            fingerprint text NOT NULL,
            model text NOT NULL,
            verdict text NOT NULL CHECK (verdict IN ('AI_REVIEWED','NEEDS_DECISION','REFERENCE_ONLY')),
            reasons text[] NOT NULL,
            suggestion text,
            evidence jsonb NOT NULL,
            reviewed_at timestamptz NOT NULL DEFAULT now()
        );
        CREATE INDEX ai_verdict ON rag.ai_reviews(verdict);
    """)


def downgrade():
    op.execute("DROP TABLE rag.ai_reviews")
