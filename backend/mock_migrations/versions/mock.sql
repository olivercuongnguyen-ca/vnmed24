CREATE TABLE import_runs (
    id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    fingerprint text UNIQUE NOT NULL, report jsonb NOT NULL,
    created_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE medicines
    ADD COLUMN normalized_name text,
    ADD COLUMN registration_number text,
    ADD COLUMN active_ingredient text,
    ADD COLUMN manufacturer text,
    ADD COLUMN country text,
    ADD COLUMN prescription_type text NOT NULL DEFAULT 'UNKNOWN'
        CHECK (prescription_type IN ('OTC','RX','UNKNOWN')),
    ADD COLUMN is_active boolean NOT NULL DEFAULT true,
    ADD COLUMN data_origin text NOT NULL DEFAULT 'SYNTHETIC';
CREATE INDEX medicine_names ON medicines(normalized_name);
CREATE INDEX medicine_reg ON medicines(registration_number);

CREATE TABLE medicine_skus (
    id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    sku_code text UNIQUE NOT NULL, medicine_id bigint NOT NULL REFERENCES medicines,
    packaging text NOT NULL, sale_unit text NOT NULL,
    is_sellable boolean NOT NULL DEFAULT false
);
CREATE INDEX sku_medicine ON medicine_skus(medicine_id);
CREATE TABLE medicine_sources (
    id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    run_id bigint NOT NULL REFERENCES import_runs,
    sku_id bigint NOT NULL REFERENCES medicine_skus,
    external_id text NOT NULL, source_url text NOT NULL, crawled_at text NOT NULL,
    declared_at timestamptz NOT NULL, otc_external_id text,
    UNIQUE(run_id,external_id), UNIQUE(id,sku_id)
);
CREATE INDEX source_sku ON medicine_sources(sku_id);
CREATE TABLE medicine_prices (
    id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    sku_id bigint NOT NULL REFERENCES medicine_skus, source_id bigint NOT NULL,
    reference_price numeric NOT NULL CHECK(reference_price>0),
    cost_price numeric NOT NULL CHECK(cost_price>0),
    selling_price bigint NOT NULL CHECK(selling_price>0),
    effective_from timestamptz NOT NULL, effective_to timestamptz,
    price_source text NOT NULL DEFAULT 'MOCK_DAV_120',
    FOREIGN KEY(source_id,sku_id) REFERENCES medicine_sources(id,sku_id),
    CHECK(effective_to IS NULL OR effective_to>effective_from)
);
CREATE UNIQUE INDEX current_price ON medicine_prices(sku_id) WHERE effective_to IS NULL;
CREATE TABLE warehouses (
    id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    code text NOT NULL UNIQUE, profile text NOT NULL, seed bigint NOT NULL,
    as_of date NOT NULL, run_id bigint NOT NULL REFERENCES import_runs
);
CREATE TABLE inventory_batches (
    id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    warehouse_id bigint NOT NULL REFERENCES warehouses,
    sku_id bigint NOT NULL REFERENCES medicine_skus,
    batch_number text UNIQUE NOT NULL,
    manufactured_date date NOT NULL, expiry_date date NOT NULL,
    quantity_on_hand integer NOT NULL CHECK(quantity_on_hand>=0),
    quantity_reserved integer NOT NULL DEFAULT 0 CHECK(quantity_reserved BETWEEN 0 AND quantity_on_hand),
    unit_cost numeric NOT NULL CHECK(unit_cost>0),
    status text NOT NULL DEFAULT 'ACTIVE' CHECK(status IN ('ACTIVE','BLOCKED')),
    CHECK(expiry_date>manufactured_date), UNIQUE(id,sku_id)
);
CREATE INDEX fefo ON inventory_batches(sku_id,expiry_date,id);
ALTER TABLE quote_items ADD COLUMN sku_id bigint REFERENCES medicine_skus;
CREATE TABLE order_items (
    id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    order_id bigint NOT NULL REFERENCES orders, quote_item_id bigint UNIQUE NOT NULL REFERENCES quote_items,
    sku_id bigint NOT NULL REFERENCES medicine_skus,
    name text NOT NULL, strength text NOT NULL, form text NOT NULL,
    packaging text NOT NULL, unit text NOT NULL,
    quantity integer NOT NULL CHECK(quantity>0), unit_price bigint NOT NULL CHECK(unit_price>0),
    line_total bigint GENERATED ALWAYS AS (quantity::bigint*unit_price) STORED,
    UNIQUE(id,sku_id)
);
CREATE INDEX lines_by_order ON order_items(order_id);
CREATE TABLE inventory_reservations (
    id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    order_item_id bigint NOT NULL, batch_id bigint NOT NULL, sku_id bigint NOT NULL,
    quantity integer NOT NULL CHECK(quantity>0),
    status text NOT NULL CHECK(status IN ('RESERVED','RELEASED','ISSUED')),
    FOREIGN KEY(order_item_id,sku_id) REFERENCES order_items(id,sku_id),
    FOREIGN KEY(batch_id,sku_id) REFERENCES inventory_batches(id,sku_id),
    UNIQUE(order_item_id,batch_id), UNIQUE(id,batch_id)
);
CREATE TABLE stock_movements (
    id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    batch_id bigint NOT NULL REFERENCES inventory_batches,
    reservation_id bigint, kind text NOT NULL CHECK(kind IN ('OPENING','RESTOCK','RESERVE','RELEASE','ISSUE')),
    quantity integer NOT NULL CHECK(quantity>0),
    request_id text UNIQUE NOT NULL, created_at timestamptz NOT NULL,
    FOREIGN KEY(reservation_id,batch_id) REFERENCES inventory_reservations(id,batch_id),
    CHECK ((reservation_id IS NULL) = (kind IN ('OPENING','RESTOCK'))),
    UNIQUE(reservation_id,kind)
);
CREATE INDEX movements_batch ON stock_movements(batch_id);
CREATE TABLE shipments (
    id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    order_id bigint UNIQUE NOT NULL REFERENCES orders, tracking_code text UNIQUE NOT NULL,
    recipient_name text NOT NULL, recipient_phone text NOT NULL, recipient_address text NOT NULL,
    carrier_name text NOT NULL DEFAULT 'Demo Express', shipping_fee integer NOT NULL DEFAULT 0 CHECK(shipping_fee=0),
    estimated_delivery_at timestamptz NOT NULL, shipped_at timestamptz, delivered_at timestamptz,
    CHECK(delivered_at IS NULL OR (shipped_at IS NOT NULL AND delivered_at>=shipped_at))
);
CREATE VIEW mock_stock AS
SELECT s.sku_code, s.id AS sku_id, sum(b.quantity_on_hand) AS on_hand,
       sum(b.quantity_reserved) AS reserved,
       sum(CASE WHEN b.status='ACTIVE' AND b.expiry_date>w.as_of
           THEN b.quantity_on_hand-b.quantity_reserved ELSE 0 END) AS available,
       bool_and(b.expiry_date<=w.as_of) AS expired_only,
       bool_or(b.expiry_date>w.as_of AND b.expiry_date<=w.as_of+30) AS near_expiry
FROM medicine_skus s JOIN inventory_batches b ON s.id=b.sku_id
JOIN warehouses w ON w.id=b.warehouse_id GROUP BY s.id;
CREATE VIEW mock_orders AS
SELECT o.id, o.prescription_id, o.quote_id,
       CASE o.status WHEN 'DELIVERING' THEN 'SHIPPING' WHEN 'DELIVERED' THEN 'COMPLETED' ELSE o.status END AS status,
       (SELECT sum(line_total) FROM order_items WHERE order_id=o.id) AS total_vnd,
       s.tracking_code FROM orders o LEFT JOIN shipments s ON s.order_id=o.id;
