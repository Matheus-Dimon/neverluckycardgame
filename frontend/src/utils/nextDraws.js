import { CARD_OPTIONS } from './cards.js'

const byId = (id) => CARD_OPTIONS.P1.find(c => c.id === id) || CARD_OPTIONS.P2.find(c => c.id === id)

/**
 * The cards the player will draw, in order. The deck has no luck: it is drawn from the top, in the
 * order it was built. In a local match it is in the state; online the server sends the ids of what
 * is left of the player's own deck (PlayerStateDTO.nextDraws), so it does not matter whether the deck
 * was built now or saved, nor whether the match was picked up again.
 */
export function upcomingCards(player) {
  if (player?.deck?.length) return player.deck
  return (player?.nextDraws || []).map(byId).filter(Boolean)
}
