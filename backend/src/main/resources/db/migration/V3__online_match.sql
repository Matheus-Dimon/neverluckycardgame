-- Counts every change made to a game, so a screen can tell a newer state from an older one
-- that merely arrived later (the same state travels by HTTP, WebSocket and polling).
ALTER TABLE games ADD COLUMN revision INTEGER NOT NULL DEFAULT 0;

-- The revision in which the card entered its current pile. Without it PostgreSQL returns the
-- cards of a lane or hand in physical order, which changes whenever a card is updated.
ALTER TABLE cards ADD COLUMN zone_order INTEGER NOT NULL DEFAULT 0;
