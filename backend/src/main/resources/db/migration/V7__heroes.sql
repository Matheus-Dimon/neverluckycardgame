-- The hero of each player: WARRIOR, MAGE or ARCHER.
-- Null in a match that was already under way: it goes on with the two chosen powers only.
ALTER TABLE player_states ADD COLUMN hero VARCHAR(20);

-- Presets saved before there were heroes fight as the warrior until their owner changes them.
ALTER TABLE presets ADD COLUMN hero VARCHAR(20) NOT NULL DEFAULT 'WARRIOR';
