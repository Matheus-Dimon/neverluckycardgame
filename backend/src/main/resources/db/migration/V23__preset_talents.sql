-- The talent tree of each deck, as "w_hide:3,w_ranks:2": every saved deck has its own.
-- Until here there was one tree for each hero (V17); the decks saved before start with their hero's.
ALTER TABLE presets ADD COLUMN talents VARCHAR(255) NOT NULL DEFAULT '';
UPDATE presets SET talents = COALESCE(
    (SELECT b.talents FROM talent_builds b WHERE b.user_id = presets.user_id AND b.hero = presets.hero), '');
