-- Before the match each player says whether they want to play first. When both want the same,
-- each one rolls a die and the higher one gets their wish.
ALTER TABLE player_states ADD COLUMN wants_first BOOLEAN;
ALTER TABLE player_states ADD COLUMN dice_roll INTEGER;

-- Who made the first move. Every match so far was started by player 1.
ALTER TABLE games ADD COLUMN first_turn VARCHAR(20) NOT NULL DEFAULT 'PLAYER1';
