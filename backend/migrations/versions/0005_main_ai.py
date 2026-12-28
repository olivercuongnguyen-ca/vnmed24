"""Main OMS sessions, draft history and reviewed DAV bindings."""
from alembic import op

revision = "0005_main_ai"
down_revision = "0004_dav_catalog"


def upgrade():
    op.execute("""
    ALTER TABLE users ADD COLUMN IF NOT EXISTS password_hash text;
    ALTER TABLE users ADD COLUMN IF NOT EXISTS email text;
    CREATE UNIQUE INDEX IF NOT EXISTS ux_users_email ON users(email) WHERE email IS NOT NULL;
    ALTER TABLE medicines ADD COLUMN IF NOT EXISTS name text,
        ADD COLUMN IF NOT EXISTS strength text,
        ADD COLUMN IF NOT EXISTS form text,
        ADD COLUMN IF NOT EXISTS unit text;
    CREATE TABLE IF NOT EXISTS user_sessions (
        id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
        user_id bigint NOT NULL REFERENCES users(id) ON DELETE CASCADE,
        token_hash text UNIQUE NOT NULL,
        created_at timestamptz NOT NULL DEFAULT now(),
        expires_at timestamptz NOT NULL,
        revoked_at timestamptz
    );
    DO $$ BEGIN
        IF to_regclass(current_schema() || '.prescription_images') IS NOT NULL THEN
            ALTER TABLE prescription_images ADD COLUMN IF NOT EXISTS draft jsonb,
                ADD COLUMN IF NOT EXISTS original_result jsonb,
                ADD COLUMN IF NOT EXISTS edit_version integer NOT NULL DEFAULT 0;
            CREATE TABLE IF NOT EXISTS draft_edits (
                image_id bigint REFERENCES prescription_images, version integer,
                actor_id bigint NOT NULL REFERENCES users, snapshot jsonb NOT NULL,
                edited_at timestamptz NOT NULL DEFAULT now(), PRIMARY KEY(image_id,version)
            );
        END IF;
    END $$;
    ALTER TABLE knowledge_documents ADD COLUMN IF NOT EXISTS normalized_ingredient text,
        ADD COLUMN IF NOT EXISTS dav_id bigint REFERENCES medicines,
        ADD COLUMN IF NOT EXISTS edit_version integer NOT NULL DEFAULT 0,
        ADD COLUMN IF NOT EXISTS withdrawn_by bigint REFERENCES users;
    DO $$ BEGIN
        IF current_schema()='vnmed24' AND EXISTS(SELECT FROM pg_roles WHERE rolname='vnmed24_api') THEN
            GRANT SELECT ON users, prescriptions, prescription_items, prescription_reviews,
                knowledge_embeddings TO vnmed24_api;
            IF to_regclass(current_schema() || '.prescription_images') IS NOT NULL THEN
                GRANT SELECT, INSERT ON prescription_images TO vnmed24_api;
            END IF;
            IF to_regclass(current_schema() || '.draft_edits') IS NOT NULL THEN
                GRANT SELECT, INSERT ON draft_edits TO vnmed24_api;
            END IF;
            GRANT SELECT,INSERT,DELETE ON user_sessions TO vnmed24_api;
            GRANT INSERT ON prescriptions,prescription_items,prescription_reviews,
                knowledge_embeddings,rag_audit_logs TO vnmed24_api;
            GRANT UPDATE(state,revision) ON prescriptions TO vnmed24_api;
            IF to_regclass(current_schema() || '.prescription_images') IS NOT NULL THEN
                GRANT UPDATE(draft,original_result,edit_version) ON prescription_images TO vnmed24_api;
            END IF;
            IF EXISTS (SELECT 1 FROM information_schema.columns WHERE table_schema=current_schema()
                AND table_name='knowledge_chunks' AND column_name='body') THEN
                GRANT UPDATE(body) ON knowledge_chunks TO vnmed24_api;
            ELSIF EXISTS (SELECT 1 FROM information_schema.columns WHERE table_schema=current_schema()
                AND table_name='knowledge_chunks' AND column_name='content') THEN
                GRANT UPDATE(content) ON knowledge_chunks TO vnmed24_api;
            END IF;
            GRANT UPDATE(dav_id,reviewer_id,approved_at,withdrawn_at,withdrawn_by,edit_version)
                ON knowledge_documents TO vnmed24_api;
        END IF;
    END $$;
    """)


def downgrade():
    # The merged V2 branch may already own these tables and columns. Keep downgrade non-destructive.
    pass

