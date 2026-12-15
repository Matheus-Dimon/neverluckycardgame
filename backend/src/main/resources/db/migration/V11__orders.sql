-- Orders and payments (Pix). The server is the only one who says an order is paid: only a signed
-- notice of the provider, or asking the provider with our credentials, moves an order to PAID.

CREATE TABLE shop_orders (
    id               BIGSERIAL PRIMARY KEY,
    user_id          BIGINT       NOT NULL REFERENCES users(id),
    product_id       VARCHAR(60)  NOT NULL,
    items            VARCHAR(400) NOT NULL,  -- the cosmetics this order gives, comma-separated
    currency         VARCHAR(3)   NOT NULL,
    amount_cents     INTEGER      NOT NULL,  -- always from the catalog, never from the client
    provider         VARCHAR(20)  NOT NULL,
    provider_ref     VARCHAR(100),           -- the charge at the provider
    status           VARCHAR(20)  NOT NULL,  -- CREATED, PENDING, PAID, EXPIRED, CANCELED, REFUNDED
    status_detail    VARCHAR(60),
    idempotency_key  VARCHAR(64)  NOT NULL,  -- made by the client, the same on every retry
    receipt_email    VARCHAR(254),
    pix_code         VARCHAR(1000),          -- "copia e cola"
    pix_image        TEXT,                   -- the QR code, base64 PNG, when the provider sends one
    created_at       TIMESTAMPTZ  NOT NULL,
    updated_at       TIMESTAMPTZ  NOT NULL,
    expires_at       TIMESTAMPTZ,
    paid_at          TIMESTAMPTZ,
    refunded_at      TIMESTAMPTZ,
    checked_at       TIMESTAMPTZ,            -- last time the provider was asked
    UNIQUE (user_id, idempotency_key)
);
CREATE UNIQUE INDEX idx_shop_orders_provider_ref ON shop_orders (provider, provider_ref);
CREATE INDEX idx_shop_orders_user ON shop_orders (user_id);
CREATE INDEX idx_shop_orders_status ON shop_orders (status, expires_at);

-- Every notice received from a provider, once: the same event delivered twice is seen here.
CREATE TABLE payment_events (
    id         BIGSERIAL PRIMARY KEY,
    provider   VARCHAR(20)  NOT NULL,
    event_key  VARCHAR(120) NOT NULL UNIQUE,
    order_id   BIGINT,
    outcome    VARCHAR(30)  NOT NULL,  -- APPLIED, DUPLICATE, IGNORED, UNKNOWN_ORDER, INVALID_SIGNATURE, ERROR
    created_at TIMESTAMPTZ  NOT NULL
);
CREATE INDEX idx_payment_events_outcome ON payment_events (outcome, created_at);
