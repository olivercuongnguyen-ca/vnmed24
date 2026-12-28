"""Add mock-only catalog, warehouse and order snapshots."""
from pathlib import Path

from alembic import op

revision = "0002_mock"
down_revision = "0001_foundation"


def upgrade():
    sql = Path(__file__).with_name("mock.sql").read_text(encoding="utf-8")
    op.get_bind().connection.driver_connection.execute(sql)


def downgrade():
    raise RuntimeError("Mock data must be retained. Use a new isolated database.")
