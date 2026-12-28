"""Main OMS sessions, draft history and reviewed DAV bindings."""
from alembic import op

revision = "0005_main_ai"
down_revision = "0004_dav_catalog"


def upgrade():
    op.execute("""
    ALTER TABLE users ADD COLUMN password_hash text;
    CREATE TABLE user_sessions (
        digest text PRIMARY KEY, user_id bigint NOT NULL REFERENCES users,
        expires_at timestamptz NOT NULL
    );
    ALTER TABLE prescription_images ADD COLUMN draft jsonb, ADD COLUMN original_result jsonb,
        ADD COLUMN edit_version integer NOT NULL DEFAULT 0;
    CREATE TABLE draft_edits (
        image_id bigint REFERENCES prescription_images, version integer,
        actor_id bigint NOT NULL REFERENCES users, snapshot jsonb NOT NULL,
        edited_at timestamptz NOT NULL DEFAULT now(), PRIMARY KEY(image_id,version)
    );
    ALTER TABLE knowledge_documents ADD COLUMN normalized_ingredient text,
        ADD COLUMN dav_id bigint REFERENCES medicines, ADD COLUMN edit_version integer NOT NULL DEFAULT 0,
        ADD COLUMN withdrawn_by bigint REFERENCES users;
    DO $$ BEGIN
        IF current_schema()='vnmed24' AND EXISTS(SELECT FROM pg_roles WHERE rolname='vnmed24_api') THEN
            GRANT SELECT ON users, draft_edits, prescription_images, prescriptions, prescription_items,
                prescription_reviews, knowledge_embeddings TO vnmed24_api;
            GRANT SELECT,INSERT,DELETE ON user_sessions TO vnmed24_api;
            GRANT INSERT ON prescriptions,prescription_images,prescription_items,prescription_reviews,
                draft_edits, knowledge_embeddings,rag_audit_logs TO vnmed24_api;
            GRANT UPDATE(state,revision) ON prescriptions TO vnmed24_api;
            GRANT UPDATE(draft,original_result,edit_version) ON prescription_images TO vnmed24_api;
            GRANT UPDATE(body) ON knowledge_chunks TO vnmed24_api;
            GRANT UPDATE(dav_id,reviewer_id,approved_at,withdrawn_at,withdrawn_by,edit_version)
                ON knowledge_documents TO vnmed24_api;
        END IF;
    END $$;
    """)


def downgrade():
    op.execute("""
    ALTER TABLE knowledge_documents DROP COLUMN normalized_ingredient, DROP COLUMN dav_id,
        DROP COLUMN edit_version, DROP COLUMN withdrawn_by;
    DROP TABLE draft_edits,user_sessions;
    ALTER TABLE prescription_images DROP COLUMN draft, DROP COLUMN original_result, DROP COLUMN edit_version;
    ALTER TABLE users DROP COLUMN password_hash;
    """)

