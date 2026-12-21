-- The talent tree each player built for each hero, as "w_hide:3,w_ranks:2" (V14 has those of one match).
-- Until here they were only in the browser: another device, or a cleared one, started from nothing.
-- No row: never saved. An empty one: the player took every point back.
CREATE TABLE talent_builds (
    id       BIGSERIAL PRIMARY KEY,
    user_id  BIGINT       NOT NULL REFERENCES users(id),
    hero     VARCHAR(16)  NOT NULL,
    talents  VARCHAR(255) NOT NULL DEFAULT '',
    UNIQUE (user_id, hero)
);
