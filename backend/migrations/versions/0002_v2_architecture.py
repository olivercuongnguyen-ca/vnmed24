"""VNMED24 v2 architecture schema (11 tables + pgvector HNSW index)."""
from alembic import op

revision = "0002_v2_architecture"
down_revision = "0001_foundation"
branch_labels = None
depends_on = None

V1_TABLES = (
    "chat_sessions",
    "knowledge_chunks",
    "knowledge_documents",
    "order_events",
    "orders",
    "quote_items",
    "quotes",
    "prescription_reviews",
    "prescription_items",
    "prescription_images",
    "prescriptions",
    "medicines",
    "users",
)

V2_TABLES_DROP_ORDER = (
    "knowledge_chunks",
    "knowledge_documents",
    "return_requests",
    "inventory_transactions",
    "order_events",
    "order_items",
    "orders",
    "partners",
    "medicines",
    "user_sessions",
    "users",
)


def upgrade() -> None:
    op.execute(f"DROP TABLE IF EXISTS {', '.join(V1_TABLES)} CASCADE")

    # Enable pgvector safely for both Supabase (extensions schema) and local Postgres.
    op.execute("""
        DO $$
        BEGIN
            IF NOT EXISTS (SELECT 1 FROM pg_extension WHERE extname = 'vector') THEN
                IF EXISTS (SELECT 1 FROM pg_namespace WHERE nspname = 'extensions') THEN
                    CREATE EXTENSION vector WITH SCHEMA extensions;
                ELSE
                    CREATE EXTENSION vector;
                END IF;
            END IF;
        END $$;
    """)

    op.execute("""
        CREATE TABLE users (
            id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
            username text UNIQUE NOT NULL,
            display_name text NOT NULL,
            role text NOT NULL CHECK (role IN ('BUYER', 'PHARMACIST', 'SHIPPER')),
            created_at timestamptz NOT NULL DEFAULT now()
        )
    """)

    op.execute("""
        CREATE TABLE user_sessions (
            id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
            user_id bigint NOT NULL REFERENCES users(id) ON DELETE CASCADE,
            token_hash text UNIQUE NOT NULL,
            created_at timestamptz NOT NULL DEFAULT now(),
            expires_at timestamptz NOT NULL,
            revoked_at timestamptz
        )
    """)
    op.execute("CREATE INDEX ix_user_sessions_user_id ON user_sessions(user_id)")

    op.execute("""
        CREATE TABLE medicines (
            id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
            code text UNIQUE NOT NULL,
            brand_name text NOT NULL,
            active_ingredient text NOT NULL,
            dosage_form text NOT NULL,
            unit text NOT NULL,
            listed_price integer NOT NULL CHECK (listed_price >= 0),
            cost_price integer NOT NULL CHECK (cost_price >= 0),
            stock_quantity integer NOT NULL DEFAULT 0 CHECK (stock_quantity >= 0),
            is_active boolean NOT NULL DEFAULT true,
            updated_at timestamptz NOT NULL DEFAULT now()
        )
    """)

    op.execute("""
        CREATE TABLE partners (
            id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
            name text UNIQUE NOT NULL,
            phone text NOT NULL,
            address text NOT NULL,
            district text NOT NULL,
            lat double precision NOT NULL,
            lng double precision NOT NULL,
            is_active boolean NOT NULL DEFAULT true
        )
    """)

    op.execute("""
        CREATE TABLE orders (
            id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
            buyer_id bigint NOT NULL REFERENCES users(id),
            file_object_key text NOT NULL,
            file_mime_type text NOT NULL,
            status text NOT NULL DEFAULT 'AI_PROCESSING' CHECK (status IN (
                'AI_PROCESSING',
                'DRAFT_FOR_CUSTOMER',
                'PENDING_PHARMACIST',
                'PENDING_RECONFIRM',
                'APPROVED_DISPATCH',
                'SHIPPING',
                'DELIVERED',
                'CANCELLED',
                'REJECTED',
                'RETURN_REQUESTED',
                'RETURNED',
                'RETURN_REJECTED'
            )),
            total_amount integer CHECK (total_amount IS NULL OR total_amount >= 0),
            revision integer NOT NULL DEFAULT 1 CHECK (revision > 0),
            idempotency_key text,
            reject_reason text,
            created_at timestamptz NOT NULL DEFAULT now(),
            updated_at timestamptz NOT NULL DEFAULT now()
        )
    """)
    op.execute("""
        CREATE UNIQUE INDEX uq_orders_idempotency_key
        ON orders(idempotency_key)
        WHERE idempotency_key IS NOT NULL
    """)
    op.execute("CREATE INDEX ix_orders_buyer_id ON orders(buyer_id)")
    op.execute("CREATE INDEX ix_orders_status ON orders(status)")

    op.execute("""
        CREATE TABLE order_items (
            id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
            order_id bigint NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
            medicine_id bigint REFERENCES medicines(id),
            extracted_json jsonb NOT NULL DEFAULT '{}'::jsonb,
            drug_name text NOT NULL,
            dosage text,
            quantity integer NOT NULL CHECK (quantity > 0),
            supply_source text NOT NULL DEFAULT 'INTERNAL'
                CHECK (supply_source IN ('INTERNAL', 'PARTNER')),
            partner_id bigint REFERENCES partners(id),
            pricing_status text NOT NULL DEFAULT 'PENDING_PRICE'
                CHECK (pricing_status IN ('PRICED', 'PENDING_PRICE')),
            partner_cost_price integer CHECK (partner_cost_price IS NULL OR partner_cost_price > 0),
            unit_price integer CHECK (unit_price IS NULL OR unit_price > 0),
            line_total integer CHECK (line_total IS NULL OR line_total > 0),
            CONSTRAINT ck_order_items_priced_requires_unit_price
                CHECK (pricing_status <> 'PRICED' OR unit_price IS NOT NULL),
            CONSTRAINT ck_order_items_partner_price_cap
                CHECK (
                    NOT (medicine_id IS NULL AND (pricing_status = 'PRICED' OR unit_price IS NOT NULL))
                    OR (
                        partner_cost_price IS NOT NULL
                        AND unit_price IS NOT NULL
                        AND unit_price <= floor(partner_cost_price * 1.30)
                    )
                )
        )
    """)
    op.execute("CREATE INDEX ix_order_items_order_id ON order_items(order_id)")

    op.execute("""
        CREATE TABLE order_events (
            id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
            order_id bigint NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
            from_status text,
            to_status text NOT NULL,
            actor_id bigint NOT NULL REFERENCES users(id),
            note text,
            created_at timestamptz NOT NULL DEFAULT now()
        )
    """)
    op.execute("CREATE INDEX ix_order_events_order_id ON order_events(order_id)")

    op.execute("""
        CREATE TABLE inventory_transactions (
            id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
            medicine_id bigint NOT NULL REFERENCES medicines(id),
            order_id bigint NOT NULL REFERENCES orders(id),
            delta_qty integer NOT NULL CHECK (delta_qty <> 0),
            reason text NOT NULL CHECK (reason IN ('DISPATCH', 'RETURN_APPROVED')),
            actor_id bigint NOT NULL REFERENCES users(id),
            created_at timestamptz NOT NULL DEFAULT now(),
            CONSTRAINT ck_inventory_tx_sign CHECK (
                (reason = 'DISPATCH' AND delta_qty < 0)
                OR (reason = 'RETURN_APPROVED' AND delta_qty > 0)
            )
        )
    """)

    op.execute("""
        CREATE TABLE return_requests (
            id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
            order_id bigint NOT NULL REFERENCES orders(id),
            buyer_id bigint NOT NULL REFERENCES users(id),
            reason text NOT NULL,
            status text NOT NULL DEFAULT 'PENDING'
                CHECK (status IN ('PENDING', 'APPROVED', 'REJECTED')),
            reviewer_id bigint REFERENCES users(id),
            reviewed_at timestamptz,
            created_at timestamptz NOT NULL DEFAULT now(),
            CONSTRAINT ck_return_requests_review
                CHECK ((reviewer_id IS NULL) = (reviewed_at IS NULL))
        )
    """)

    op.execute("""
        CREATE TABLE knowledge_documents (
            id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
            title text NOT NULL,
            active_ingredient text NOT NULL,
            source_name text NOT NULL DEFAULT 'Dược Thư Quốc Gia Việt Nam',
            version text NOT NULL,
            approved_at timestamptz,
            withdrawn_at timestamptz,
            UNIQUE (title, source_name, version)
        )
    """)

    op.execute("""
        CREATE TABLE knowledge_chunks (
            id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
            document_id bigint NOT NULL REFERENCES knowledge_documents(id) ON DELETE CASCADE,
            chunk_index integer NOT NULL CHECK (chunk_index >= 0),
            section_title text NOT NULL,
            page_ref text,
            content text NOT NULL,
            metadata jsonb NOT NULL DEFAULT '{}'::jsonb,
            embedding vector(768),
            UNIQUE (document_id, chunk_index)
        )
    """)
    op.execute("""
        CREATE INDEX ix_knowledge_chunks_embedding_hnsw
        ON knowledge_chunks
        USING hnsw (embedding vector_cosine_ops)
    """)


def downgrade() -> None:
    op.execute(f"DROP TABLE IF EXISTS {', '.join(V2_TABLES_DROP_ORDER)} CASCADE")

    # Restore 0001_foundation schema so downgrade remains clean and reversible.
    op.execute("""
        CREATE TABLE users (
            id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
            created_at timestamptz NOT NULL DEFAULT now(),
            email text UNIQUE NOT NULL,
            role text NOT NULL CHECK (role IN ('BUYER','PHARMACIST'))
        )
    """)
    op.execute("""
        CREATE TABLE medicines (
            id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
            created_at timestamptz NOT NULL DEFAULT now(),
            code text UNIQUE NOT NULL, name text NOT NULL,
            strength text NOT NULL, form text NOT NULL, unit text NOT NULL
        )
    """)
    op.execute("""
        CREATE TABLE prescriptions (
            id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
            created_at timestamptz NOT NULL DEFAULT now(),
            owner_id bigint NOT NULL REFERENCES users,
            revision integer NOT NULL DEFAULT 1 CHECK (revision > 0),
            state text NOT NULL DEFAULT 'READING'
                CHECK (state IN ('READING','REVIEW','APPROVED','NEEDS_INFO','REJECTED'))
        )
    """)
    op.execute("""
        CREATE TABLE prescription_images (
            id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
            created_at timestamptz NOT NULL DEFAULT now(),
            prescription_id bigint NOT NULL REFERENCES prescriptions,
            revision integer NOT NULL CHECK (revision > 0),
            object_key text UNIQUE NOT NULL,
            UNIQUE (prescription_id, revision)
        )
    """)
    op.execute("""
        CREATE TABLE prescription_items (
            id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
            created_at timestamptz NOT NULL DEFAULT now(),
            image_id bigint NOT NULL REFERENCES prescription_images,
            position integer NOT NULL CHECK (position > 0),
            medicine_id bigint REFERENCES medicines,
            extraction jsonb NOT NULL, approved jsonb,
            UNIQUE (image_id, position)
        )
    """)
    op.execute("""
        CREATE TABLE prescription_reviews (
            id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
            created_at timestamptz NOT NULL DEFAULT now(),
            image_id bigint NOT NULL REFERENCES prescription_images,
            reviewer_id bigint NOT NULL REFERENCES users,
            decision text NOT NULL CHECK (decision IN ('APPROVED','NEEDS_INFO','REJECTED')),
            changes jsonb NOT NULL, reason text,
            CHECK (decision = 'APPROVED' OR coalesce(trim(reason),'') <> '')
        )
    """)
    op.execute("""
        CREATE TABLE quotes (
            id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
            created_at timestamptz NOT NULL DEFAULT now(),
            prescription_id bigint NOT NULL REFERENCES prescriptions,
            revision integer NOT NULL,
            state text NOT NULL DEFAULT 'DRAFT' CHECK (state IN ('DRAFT','SENT','ACCEPTED','CANCELLED')),
            FOREIGN KEY (prescription_id, revision) REFERENCES prescription_images(prescription_id, revision),
            UNIQUE (prescription_id,id)
        )
    """)
    op.execute("""
        CREATE TABLE quote_items (
            id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
            created_at timestamptz NOT NULL DEFAULT now(),
            quote_id bigint NOT NULL REFERENCES quotes,
            item_id bigint NOT NULL REFERENCES prescription_items,
            available boolean NOT NULL,
            quantity integer NOT NULL CHECK (quantity > 0),
            unit text NOT NULL,
            unit_price bigint CHECK (unit_price > 0),
            CHECK (NOT available OR unit_price IS NOT NULL),
            UNIQUE (quote_id,item_id)
        )
    """)
    op.execute("""
        CREATE TABLE orders (
            id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
            created_at timestamptz NOT NULL DEFAULT now(),
            prescription_id bigint UNIQUE NOT NULL,
            quote_id bigint UNIQUE NOT NULL,
            FOREIGN KEY (prescription_id,quote_id) REFERENCES quotes(prescription_id,id),
            status text NOT NULL DEFAULT 'CONFIRMED'
                CHECK (status IN ('CONFIRMED','PREPARING','DELIVERING','DELIVERED','CANCELLED'))
        )
    """)
    op.execute("""
        CREATE TABLE order_events (
            id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
            created_at timestamptz NOT NULL DEFAULT now(),
            order_id bigint NOT NULL REFERENCES orders,
            actor_id bigint NOT NULL REFERENCES users,
            previous_status text, next_status text NOT NULL,
            UNIQUE (order_id,next_status)
        )
    """)
    op.execute("""
        CREATE TABLE knowledge_documents (
            id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
            created_at timestamptz NOT NULL DEFAULT now(),
            medicine_id bigint NOT NULL REFERENCES medicines,
            title text NOT NULL, source text NOT NULL, version text NOT NULL,
            reviewer_id bigint REFERENCES users, approved_at timestamptz, withdrawn_at timestamptz,
            CHECK ((approved_at IS NULL) = (reviewer_id IS NULL)),
            UNIQUE (medicine_id,source,version)
        )
    """)
    op.execute("""
        CREATE TABLE knowledge_chunks (
            id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
            created_at timestamptz NOT NULL DEFAULT now(),
            document_id bigint NOT NULL REFERENCES knowledge_documents,
            topic text NOT NULL, body text NOT NULL,
            UNIQUE (document_id,topic)
        )
    """)
    op.execute("""
        CREATE TABLE chat_sessions (
            id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
            created_at timestamptz NOT NULL DEFAULT now(),
            owner_id bigint NOT NULL REFERENCES users,
            image_id bigint REFERENCES prescription_images,
            selected_item_id bigint REFERENCES prescription_items,
            expires_at timestamptz NOT NULL
        )
    """)
    op.execute("CREATE UNIQUE INDEX one_sent ON quotes(prescription_id) WHERE state='SENT'")
    op.execute("CREATE INDEX requests_by_owner ON prescriptions(owner_id)")
