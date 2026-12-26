-- The shop sells 3 and 6 more places for decks (PresetService.EXTRA_SLOTS): up to 12, no longer 3.
ALTER TABLE presets DROP CONSTRAINT IF EXISTS presets_slot_check;
ALTER TABLE presets ADD CONSTRAINT presets_slot_check CHECK (slot BETWEEN 1 AND 12);

-- The look saved with a deck, worn when the deck is played: "SLOT=item", comma-separated
-- (HERO_SKIN:<hero>, CARD_FRAME, BOARD, TITLE, BADGE, VICTORY_ANIMATION). Null: the deck brings no look.
ALTER TABLE presets ADD COLUMN looks VARCHAR(600);
