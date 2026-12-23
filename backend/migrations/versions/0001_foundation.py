"""VNMED24 demo data model."""
from alembic import op

revision = "0001_foundation"
down_revision = None

# Use the same identity and timestamp convention across the domain.
TABLES = {
    "users": """
        email text UNIQUE NOT NULL,
        role text NOT NULL CHECK (role IN ('BUYER','PHARMACIST'))
    """,
    "medicines": """
        code text UNIQUE NOT NULL, name text NOT NULL,
        strength text NOT NULL, form text NOT NULL, unit text NOT NULL
    """,
    "prescriptions": """
        owner_id bigint NOT NULL REFERENCES users,
        revision integer NOT NULL DEFAULT 1 CHECK (revision > 0),
        state text NOT NULL DEFAULT 'READING'
            CHECK (state IN ('READING','REVIEW','APPROVED','NEEDS_INFO','REJECTED'))
    """,
    "prescription_images": """
        prescription_id bigint NOT NULL REFERENCES prescriptions,
        revision integer NOT NULL CHECK (revision > 0),
        object_key text UNIQUE NOT NULL,
        UNIQUE (prescription_id, revision)
    """,
    "prescription_items": """
        image_id bigint NOT NULL REFERENCES prescription_images,
        position integer NOT NULL CHECK (position > 0),
        medicine_id bigint REFERENCES medicines,
        extraction jsonb NOT NULL, approved jsonb,
        UNIQUE (image_id, position)
    """,
    "prescription_reviews": """
        image_id bigint NOT NULL REFERENCES prescription_images,
        reviewer_id bigint NOT NULL REFERENCES users,
        decision text NOT NULL CHECK (decision IN ('APPROVED','NEEDS_INFO','REJECTED')),
        changes jsonb NOT NULL, reason text,
        CHECK (decision = 'APPROVED' OR coalesce(trim(reason),'') <> '')
    """,
    "quotes": """
        prescription_id bigint NOT NULL REFERENCES prescriptions,
        revision integer NOT NULL,
        state text NOT NULL DEFAULT 'DRAFT' CHECK (state IN ('DRAFT','SENT','ACCEPTED','CANCELLED')),
        FOREIGN KEY (prescription_id, revision) REFERENCES prescription_images(prescription_id, revision),
        UNIQUE (prescription_id,id)
    """,
    "quote_items": """
        quote_id bigint NOT NULL REFERENCES quotes,
        item_id bigint NOT NULL REFERENCES prescription_items,
        available boolean NOT NULL,
        quantity integer NOT NULL CHECK (quantity > 0),
        unit text NOT NULL,
        unit_price bigint CHECK (unit_price > 0),
        CHECK (NOT available OR unit_price IS NOT NULL),
        UNIQUE (quote_id,item_id)
    """,
    "orders": """
        prescription_id bigint UNIQUE NOT NULL,
        quote_id bigint UNIQUE NOT NULL,
        FOREIGN KEY (prescription_id,quote_id) REFERENCES quotes(prescription_id,id),
        status text NOT NULL DEFAULT 'CONFIRMED'
            CHECK (status IN ('CONFIRMED','PREPARING','DELIVERING','DELIVERED','CANCELLED'))
    """,
    "order_events": """
        order_id bigint NOT NULL REFERENCES orders,
        actor_id bigint NOT NULL REFERENCES users,
        previous_status text, next_status text NOT NULL,
        UNIQUE (order_id,next_status)
    """,
    "knowledge_documents": """
        medicine_id bigint NOT NULL REFERENCES medicines,
        title text NOT NULL, source text NOT NULL, version text NOT NULL,
        reviewer_id bigint REFERENCES users, approved_at timestamptz, withdrawn_at timestamptz,
        CHECK ((approved_at IS NULL) = (reviewer_id IS NULL)),
        UNIQUE (medicine_id,source,version)
    """,
    "knowledge_chunks": """
        document_id bigint NOT NULL REFERENCES knowledge_documents,
        topic text NOT NULL, body text NOT NULL,
        UNIQUE (document_id,topic)
    """,
    "chat_sessions": """
        owner_id bigint NOT NULL REFERENCES users,
        image_id bigint REFERENCES prescription_images,
        selected_item_id bigint REFERENCES prescription_items,
        expires_at timestamptz NOT NULL
    """
}


def upgrade():
    for name, columns in TABLES.items():
        op.execute(f"""CREATE TABLE {name} (
            id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
            created_at timestamptz NOT NULL DEFAULT now(),
            {columns}
        )""")
    op.execute("CREATE UNIQUE INDEX one_sent ON quotes(prescription_id) WHERE state='SENT'")
    op.execute("CREATE INDEX requests_by_owner ON prescriptions(owner_id)")


def downgrade():
    for name in reversed(TABLES):
        op.drop_table(name)
