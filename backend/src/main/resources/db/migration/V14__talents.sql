-- The talent tree of each hero (frontend/src/utils/talents.js): the points the player spent, as
-- "w_hide:3,w_ranks:2". Empty for the matches from before the trees and for players who spent none.
ALTER TABLE player_states ADD COLUMN talents VARCHAR(255) NOT NULL DEFAULT '';
