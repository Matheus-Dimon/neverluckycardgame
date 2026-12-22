-- How fast the wins against the computer (Challenge and Dungeon) may come: until when the wins already
-- counted would take to play (see WinPace). Null: none waiting.
ALTER TABLE player_progress ADD COLUMN wins_paced_until TIMESTAMP;
