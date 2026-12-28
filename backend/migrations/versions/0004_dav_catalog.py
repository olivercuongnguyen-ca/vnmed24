"""Publish verified DAV snapshots without replacing OMS records."""
from alembic import op

revision = "0004_dav_catalog"
down_revision = "0003_hybrid_rag_indexes"


def upgrade():
    op.execute("""
        CREATE TABLE import_runs (
            id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
            fingerprint text UNIQUE NOT NULL, report jsonb NOT NULL,
            started_at timestamptz DEFAULT now(), published_at timestamptz
        );
        CREATE TABLE import_batches (
            run_id bigint REFERENCES import_runs, stage text, batch_no integer,
            row_count integer NOT NULL, error text, updated_at timestamptz DEFAULT now(),
            PRIMARY KEY(run_id,stage,batch_no)
        );
        ALTER TABLE medicines ADD COLUMN run_id bigint REFERENCES import_runs,
            ADD COLUMN registration text, ADD COLUMN ingredient text,
            ADD COLUMN manufacturer text, ADD COLUMN country text,
            ADD COLUMN classification text CHECK (classification IN ('OTC','UNKNOWN')),
            ADD COLUMN search_key text, ADD COLUMN ingredient_key text,
            ADD COLUMN form_key text, ADD COLUMN country_key text;
        CREATE TABLE medicine_skus (
            sku_code text PRIMARY KEY, medicine_id bigint NOT NULL REFERENCES medicines,
            pack text NOT NULL, unit text NOT NULL
        );
        CREATE INDEX dav_sku_medicine ON medicine_skus(medicine_id);
        CREATE TABLE medicine_prices (
            sku_code text PRIMARY KEY REFERENCES medicine_skus,
            wholesale numeric NOT NULL CHECK(wholesale>0), declared_at timestamptz NOT NULL
        );
        CREATE TABLE medicine_sources (
            sku_code text PRIMARY KEY REFERENCES medicine_skus,
            external_id bigint UNIQUE NOT NULL, url text NOT NULL, crawled_at timestamptz NOT NULL,
            otc_id text
        );
        DO $$ BEGIN
            IF EXISTS (SELECT 1 FROM information_schema.columns
                WHERE table_schema=current_schema() AND table_name='medicines' AND column_name='name') THEN
                CREATE VIEW dav_catalog AS
                    SELECT m.id,m.code,m.name,m.strength,m.form,m.registration,m.ingredient,
                           m.manufacturer,m.country,m.classification,m.search_key,m.ingredient_key,
                           m.form_key,m.country_key
                    FROM medicines m JOIN import_runs r ON r.id=m.run_id WHERE r.published_at IS NOT NULL;
            ELSE
                CREATE VIEW dav_catalog AS
                    SELECT m.id,m.code,m.brand_name AS name,''::text AS strength,m.dosage_form AS form,
                           m.registration,m.ingredient,m.manufacturer,m.country,m.classification,
                           m.search_key,m.ingredient_key,m.form_key,m.country_key
                    FROM medicines m JOIN import_runs r ON r.id=m.run_id WHERE r.published_at IS NOT NULL;
            END IF;
        END $$;
        CREATE VIEW dav_packages AS
            SELECT s.*,p.wholesale,p.declared_at,d.external_id,d.url,d.crawled_at,d.otc_id
            FROM medicine_skus s JOIN dav_catalog m ON m.id=s.medicine_id
            JOIN medicine_prices p USING(sku_code) JOIN medicine_sources d USING(sku_code);
    """)
    for table in ("dav_price_raw", "dav_otc_raw"):
        op.execute(f"""CREATE TABLE {table} (
            run_id bigint REFERENCES import_runs, row_no integer, payload jsonb NOT NULL,
            PRIMARY KEY(run_id,row_no))""")
    op.execute("""
        DO $$ BEGIN
            IF current_schema()='vnmed24' AND EXISTS (SELECT FROM pg_roles WHERE rolname='vnmed24_api') THEN
                GRANT SELECT ON dav_catalog,dav_packages TO vnmed24_api;
            END IF;
        END $$;
    """)


def downgrade():
    op.execute("""
        DROP VIEW dav_packages,dav_catalog;
        DROP TABLE medicine_prices,medicine_sources,medicine_skus,dav_price_raw,dav_otc_raw,import_batches;
        ALTER TABLE medicines DROP COLUMN run_id, DROP COLUMN registration, DROP COLUMN ingredient,
            DROP COLUMN manufacturer, DROP COLUMN country, DROP COLUMN classification,
            DROP COLUMN search_key, DROP COLUMN ingredient_key, DROP COLUMN form_key, DROP COLUMN country_key;
        DROP TABLE import_runs;
    """)
