"""Use 1024-dimensional embeddings without silently discarding vectors."""
from alembic import op

revision = "0003_embedding_1024"
down_revision = "0002_v2_architecture"
branch_labels = None
depends_on = None


def _resize(dimensions: int) -> None:
    # Prevent concurrent writes between checking the data and altering the column.
    op.execute("LOCK TABLE knowledge_chunks IN ACCESS EXCLUSIVE MODE")
    if op.get_bind().exec_driver_sql(
        "SELECT EXISTS (SELECT 1 FROM knowledge_chunks WHERE embedding IS NOT NULL)"
    ).scalar_one():
        raise RuntimeError(
            "Existing embeddings cannot be resized. Back up and plan re-embedding "
            "from the original text before changing dimensions."
        )
    # PostgreSQL rebuilds dependent indexes, preserving HNSW cosine settings.
    op.execute(f"ALTER TABLE knowledge_chunks ALTER COLUMN embedding TYPE vector({dimensions})")


def upgrade() -> None:
    _resize(1024)


def downgrade() -> None:
    _resize(768)
