-- The Dungeon (roguelike mode): one row per run. A run goes floor by floor against the computer;
-- the first defeat ends it. The ranking keeps each player's best run.
CREATE TABLE rogue_runs (
    id          BIGSERIAL PRIMARY KEY,
    user_id     BIGINT      NOT NULL REFERENCES users(id),
    hero        VARCHAR(16) NOT NULL,
    floor       INTEGER     NOT NULL DEFAULT 1,   -- the floor to face now (cleared: floor - 1)
    score       INTEGER     NOT NULL DEFAULT 0,
    finished    BOOLEAN     NOT NULL DEFAULT FALSE,
    started_at  TIMESTAMP   NOT NULL,
    ended_at    TIMESTAMP
);
CREATE INDEX idx_rogue_runs_user ON rogue_runs (user_id, finished);
CREATE INDEX idx_rogue_runs_score ON rogue_runs (score DESC);
