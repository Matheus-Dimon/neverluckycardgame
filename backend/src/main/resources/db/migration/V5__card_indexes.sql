-- Every move loads the piles of both players and the effects of each card. Without these indexes
-- each of those reads went through the cards of every match ever played.
CREATE INDEX idx_cards_hand      ON cards (hand_state_id)      WHERE hand_state_id IS NOT NULL;
CREATE INDEX idx_cards_deck      ON cards (deck_state_id)      WHERE deck_state_id IS NOT NULL;
CREATE INDEX idx_cards_melee     ON cards (melee_state_id)     WHERE melee_state_id IS NOT NULL;
CREATE INDEX idx_cards_ranged    ON cards (ranged_state_id)    WHERE ranged_state_id IS NOT NULL;
CREATE INDEX idx_cards_graveyard ON cards (graveyard_state_id) WHERE graveyard_state_id IS NOT NULL;

CREATE INDEX idx_card_effects_card    ON card_effects (card_id);
CREATE INDEX idx_hero_powers_state    ON player_hero_powers (player_state_id);
CREATE INDEX idx_passive_skills_state ON player_passive_skills (player_state_id);
