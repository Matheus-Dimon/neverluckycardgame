-- Up to 3 saved setups (passives + deck + hero powers) per account.
-- The lists are comma-separated ids, in the order the player chose: for the deck,
-- that order is the draw order.
CREATE TABLE presets (
    id             BIGSERIAL PRIMARY KEY,
    user_id        BIGINT NOT NULL REFERENCES users(id),
    slot           INTEGER NOT NULL CHECK (slot BETWEEN 1 AND 3),
    name           VARCHAR(30) NOT NULL,
    passive_skills VARCHAR(255) NOT NULL,
    deck_cards     VARCHAR(255) NOT NULL,
    hero_powers    VARCHAR(255) NOT NULL,
    UNIQUE (user_id, slot)
);

-- Each hero power can be used once per turn, so which ones were used has to be known.
-- has_used_hero_power is no longer read; it stays so the previous version keeps running
-- while this one is being deployed.
ALTER TABLE player_states ADD COLUMN used_hero_powers VARCHAR(255) NOT NULL DEFAULT '';
