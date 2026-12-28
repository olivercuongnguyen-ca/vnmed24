"""Link reviewed drafts, immutable quotes and single-effect inventory events."""

from alembic import op

revision = "0008_orders"
down_revision = "0007_monographs"
branch_labels = depends_on = None


def upgrade():
    op.execute("""
        ALTER TABLE rx.drafts ADD COLUMN submitted boolean NOT NULL DEFAULT false;
        ALTER TABLE orders
          ADD COLUMN draft_id bigint UNIQUE REFERENCES rx.drafts(id),
          ADD COLUMN draft_version integer,
          ADD COLUMN confirmed_revision integer,
          ADD COLUMN reviewed_by bigint REFERENCES users(id);
        ALTER TABLE order_events ADD COLUMN revision integer, ADD COLUMN quote jsonb;
        ALTER TABLE order_items ALTER COLUMN quantity DROP NOT NULL;
        ALTER TABLE order_items ADD CONSTRAINT priced_quantity
            CHECK (pricing_status <> 'PRICED' OR quantity IS NOT NULL);
        CREATE UNIQUE INDEX one_return_per_order ON return_requests(order_id);
        CREATE TABLE rx.confirmations (
            buyer_id bigint NOT NULL REFERENCES users(id),
            request_key text NOT NULL,
            order_id bigint NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
            revision integer NOT NULL, PRIMARY KEY(buyer_id,request_key)
        );
        ALTER TABLE inventory_transactions
            DROP CONSTRAINT inventory_transactions_reason_check,
            DROP CONSTRAINT ck_inventory_tx_sign,
            ADD CONSTRAINT movement_sign CHECK (
                (reason='DISPATCH' AND delta_qty < 0) OR
                (reason IN ('RETURN_APPROVED','CANCEL') AND delta_qty > 0));
        CREATE UNIQUE INDEX single_movement ON inventory_transactions
            (order_id,medicine_id,(delta_qty > 0));
    """)


def downgrade():
    op.execute("""
        LOCK TABLE orders, rx.drafts IN ACCESS EXCLUSIVE MODE;
        DO $$ BEGIN
        IF EXISTS (SELECT 1 FROM orders WHERE draft_id IS NOT NULL OR reviewed_by IS NOT NULL)
           OR EXISTS (SELECT 1 FROM order_events WHERE revision IS NOT NULL)
           OR EXISTS (SELECT 1 FROM rx.confirmations)
        THEN RAISE EXCEPTION 'Preserve transaction history before rollback'; END IF;
        END $$;
        DROP INDEX single_movement;
        ALTER TABLE inventory_transactions DROP CONSTRAINT movement_sign,
          ADD CONSTRAINT inventory_transactions_reason_check CHECK (reason IN ('DISPATCH','RETURN_APPROVED')),
          ADD CONSTRAINT ck_inventory_tx_sign CHECK (
            (reason='DISPATCH' AND delta_qty<0) OR (reason='RETURN_APPROVED' AND delta_qty>0));
        DROP TABLE rx.confirmations;
        DROP INDEX one_return_per_order;
        ALTER TABLE order_items DROP CONSTRAINT priced_quantity, ALTER COLUMN quantity SET NOT NULL;
        ALTER TABLE order_events DROP COLUMN revision, DROP COLUMN quote;
        ALTER TABLE orders DROP COLUMN draft_id, DROP COLUMN draft_version,
          DROP COLUMN confirmed_revision, DROP COLUMN reviewed_by;
        ALTER TABLE rx.drafts DROP COLUMN submitted;
    """)
