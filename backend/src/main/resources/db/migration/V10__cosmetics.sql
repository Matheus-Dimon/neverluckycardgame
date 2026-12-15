-- Cosmetic items (see CosmeticCatalog for the catalog itself, kept in code like the cards).
-- Nothing here is read by the rules of a match: cosmetics never change damage, healing, mana,
-- cards, the order of the deck or access to heroes and ranked.

-- What each account owns. One row per item: owning twice is impossible. A revoked item (refund,
-- chargeback, a grant by mistake) keeps its row with revoked_at, and comes back if granted again.
CREATE TABLE user_cosmetics (
    id         BIGSERIAL PRIMARY KEY,
    user_id    BIGINT       NOT NULL REFERENCES users(id),
    item_id    VARCHAR(60)  NOT NULL,
    source     VARCHAR(20)  NOT NULL,  -- PURCHASE, GRANT, FOUNDER, PASS, SUPPORTER, REWARD
    granted_at TIMESTAMPTZ  NOT NULL,
    revoked_at TIMESTAMPTZ,
    UNIQUE (user_id, item_id)
);

-- What is in use, one item per slot: the type, or HERO_SKIN:<hero> for the skins.
CREATE TABLE user_equipped (
    user_id BIGINT      NOT NULL REFERENCES users(id),
    slot    VARCHAR(30) NOT NULL,
    item_id VARCHAR(60) NOT NULL,
    PRIMARY KEY (user_id, slot)
);

-- Every grant and revocation, by whom and why: an admin, a purchase (order id), a pass...
CREATE TABLE cosmetic_audit (
    id         BIGSERIAL PRIMARY KEY,
    user_id    BIGINT       NOT NULL REFERENCES users(id),
    item_id    VARCHAR(60)  NOT NULL,
    action     VARCHAR(10)  NOT NULL,  -- GRANT or REVOKE
    source     VARCHAR(20)  NOT NULL,
    actor_id   BIGINT       REFERENCES users(id),  -- the admin, when a person did it
    order_id   BIGINT,                             -- the order, when a payment did it
    reason     VARCHAR(300) NOT NULL,
    created_at TIMESTAMPTZ  NOT NULL
);
CREATE INDEX idx_cosmetic_audit_user ON cosmetic_audit (user_id);
