-- The time of each turn of an online match and the bots of the ranked queue.

-- When the current turn started: it lasts 40 seconds (GameService.TURN_TIME).
ALTER TABLE games ADD COLUMN turn_started_at TIMESTAMPTZ;
CREATE INDEX idx_games_turn_started ON games (status, game_phase, turn_started_at);

-- Turns in a row a player let run out without a move: at the third the match is lost.
ALTER TABLE player_states ADD COLUMN idle_turns INTEGER NOT NULL DEFAULT 0;

-- Opponents played by the server when nobody else is in the ranked queue. They cannot log in
-- (their password is no hash), stay out of the ranking and of the search for friends.
ALTER TABLE users ADD COLUMN bot BOOLEAN NOT NULL DEFAULT FALSE;
