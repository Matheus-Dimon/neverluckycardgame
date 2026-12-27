/*
 * What a card is, for its look, when its name and voice do not say it: how it strikes (attack: the
 * archetype of attacks.js), what it throws (shot), how it dies (death: of deaths.js). Only data; the
 * resolver reads it before the card's kind and school, and after a score of the card's own
 * ('attack.card-p1-001'), when there is one.
 */
export const CARD_LOOKS = {
  // Light, cost 1
  p1_001: { attack: 'crush' }, // Velho Broquel: the shield comes down, forty years of it
  p1_002: { shot: 'sling' }, // Fundeiro da Vila: a stone, wound up and let go
  p1_031: { shot: 'mist' }, // Batedora da Névoa: the arrow leaves the mist
  // Darkness, cost 1
  p2_001: { attack: 'slash' }, // Esqueleto Errante: a rusty blade
  p2_002: { shot: 'venom' }, // Goblin da Zarabatana: a dart that was never washed
  p2_031: { attack: 'thrust' }, // Saqueador Goblin: in and out, with what he took
  // The one machine of the game
  p1_024: { death: 'machine' }, // Colosso de Bronze: gears, not bones
}
