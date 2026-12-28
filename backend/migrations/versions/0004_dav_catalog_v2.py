"""Publish DAV declarations independently of V2 sellable inventory."""
from alembic import op

revision = "0004_dav_catalog_v2"
down_revision = "0003_embedding_1024"
branch_labels = None
depends_on = None


def upgrade():
    op.execute("""
        CREATE SCHEMA dav;
        CREATE TABLE dav.import_runs (
            id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
            fingerprint text UNIQUE NOT NULL, report jsonb NOT NULL,
            started_at timestamptz NOT NULL DEFAULT now(), published_at timestamptz
        );
        CREATE TABLE dav.import_batches (
            run_id bigint REFERENCES dav.import_runs ON DELETE CASCADE,
            stage text, batch_no integer, row_count integer NOT NULL, error text,
            updated_at timestamptz NOT NULL DEFAULT now(),
            PRIMARY KEY (run_id, stage, batch_no)
        );
        CREATE TABLE dav.products (
            id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
            code text UNIQUE NOT NULL, name text NOT NULL, strength text NOT NULL,
            form text NOT NULL, registration text NOT NULL, ingredient text NOT NULL,
            manufacturer text NOT NULL, country text NOT NULL,
            classification text NOT NULL CHECK (classification IN ('OTC', 'UNKNOWN')),
            run_id bigint NOT NULL REFERENCES dav.import_runs ON DELETE CASCADE,
            search_key text NOT NULL, ingredient_key text NOT NULL,
            form_key text NOT NULL, country_key text NOT NULL
        );
        CREATE TABLE dav.pack_records (
            sku_code text PRIMARY KEY,
            medicine_id bigint NOT NULL REFERENCES dav.products ON DELETE CASCADE,
            pack text NOT NULL, unit text NOT NULL,
            wholesale numeric NOT NULL CHECK (wholesale > 0),
            declared_at timestamptz NOT NULL, external_id bigint NOT NULL UNIQUE,
            url text NOT NULL CHECK (length(trim(url)) > 0),
            crawled_at timestamptz NOT NULL, otc_id text
        );
        CREATE INDEX dav_sku_medicine ON dav.pack_records(medicine_id);
        CREATE VIEW dav.catalog AS
            SELECT p.* FROM dav.products p JOIN dav.import_runs r ON p.run_id=r.id
            WHERE r.published_at IS NOT NULL;
        CREATE VIEW dav.packages AS
            SELECT s.* FROM dav.pack_records s JOIN dav.catalog c ON c.id=s.medicine_id;
    """)
    for table in ("dav_price_raw", "dav_otc_raw"):
        op.execute(f"""CREATE TABLE dav.{table} (
            run_id bigint REFERENCES dav.import_runs ON DELETE CASCADE,
            row_no integer, payload jsonb NOT NULL, PRIMARY KEY (run_id, row_no)
        )""")


def downgrade():
    op.execute("LOCK TABLE dav.import_runs IN ACCESS EXCLUSIVE MODE")
    if op.get_bind().exec_driver_sql("SELECT EXISTS (SELECT 1 FROM dav.import_runs)").scalar_one():
        raise RuntimeError("DAV import exists. Refusing to drop catalog data.")
    op.execute("""
        DROP VIEW dav.packages, dav.catalog;
        DROP TABLE dav.pack_records, dav.products, dav.dav_price_raw, dav.dav_otc_raw,
                   dav.import_batches, dav.import_runs;
        DROP SCHEMA dav;
    """)
