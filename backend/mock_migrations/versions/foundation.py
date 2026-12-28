"""Use only the approved foundation, independent of other Alembic heads."""
from importlib import import_module

base = import_module("migrations.versions.0001_foundation")
revision = base.revision
down_revision = None
upgrade = base.upgrade
downgrade = base.downgrade
