"""Image drafts are independent of orders and inventory."""
from alembic import op

revision = "0005_image_review"
down_revision = "0004_dav_catalog_v2"
branch_labels = None
depends_on = None


def upgrade():
    op.execute("""
        CREATE SCHEMA rx;
        CREATE TABLE rx.drafts (
            id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
            buyer_id bigint NOT NULL REFERENCES users,
            object_key text UNIQUE NOT NULL,
            mime text NOT NULL CHECK (mime IN ('image/png','image/jpeg')),
            original jsonb NOT NULL,
            lines jsonb NOT NULL,
            version integer NOT NULL DEFAULT 1,
            editor_id bigint REFERENCES users,
            created_at timestamptz NOT NULL DEFAULT now()
        );
        CREATE INDEX rx_by_buyer ON rx.drafts (buyer_id, id DESC);
    """)


def downgrade():
    op.execute("LOCK TABLE rx.drafts IN ACCESS EXCLUSIVE MODE")
    if op.get_bind().exec_driver_sql("SELECT EXISTS (SELECT 1 FROM rx.drafts)").scalar_one():
        raise RuntimeError("Refusing to remove existing image drafts.")
    op.execute("DROP TABLE rx.drafts; DROP SCHEMA rx")
