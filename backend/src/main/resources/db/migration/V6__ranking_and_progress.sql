-- What each player has reached in the modes against the computer.
CREATE TABLE player_progress (
    user_id         BIGINT PRIMARY KEY REFERENCES users(id),
    challenge_level INTEGER NOT NULL DEFAULT 1,  -- the rival to face now
    challenge_best  INTEGER NOT NULL DEFAULT 1,  -- the highest level ever unlocked
    story_chapters  INTEGER NOT NULL DEFAULT 0   -- chapters already won
);

-- The best result at each level of the Challenge. Somebody's score is the sum of all of them, so
-- beating the same rival again only counts when it is done better.
CREATE TABLE challenge_scores (
    id       BIGSERIAL PRIMARY KEY,
    user_id  BIGINT  NOT NULL REFERENCES users(id),
    level    INTEGER NOT NULL,
    points   INTEGER NOT NULL DEFAULT 0,
    defeats  INTEGER NOT NULL DEFAULT 0,  -- since the last victory: each one takes points away
    UNIQUE (user_id, level)
);

-- The ranked queue.
CREATE TABLE ranked_stats (
    user_id BIGINT PRIMARY KEY REFERENCES users(id),
    points  INTEGER NOT NULL DEFAULT 0,
    wins    INTEGER NOT NULL DEFAULT 0,
    losses  INTEGER NOT NULL DEFAULT 0
);
CREATE INDEX idx_ranked_points ON ranked_stats (points DESC);

ALTER TABLE games ADD COLUMN ranked BOOLEAN NOT NULL DEFAULT FALSE;
-- Points won or lost by each player, known when a ranked match ends.
ALTER TABLE games ADD COLUMN player1_rank_change INTEGER;
ALTER TABLE games ADD COLUMN player2_rank_change INTEGER;
