import { CARD_OPTIONS } from './cards.js'

const byId = (id) => CARD_OPTIONS.P1.find(c => c.id === id) || CARD_OPTIONS.P2.find(c => c.id === id)

/**
 * The cards the player will draw, in order. The deck has no luck: it is drawn from the top, in the
 * order it was built. In a local match it is in the state; online the server hides every deck and
 * sends only how many are left, and since it also draws from the top of the deck the player sent
 * (GameService.buildDeck, MatchRules draw), what is left is the end of that list.
 * Empty when the order cannot be known (an online match picked up again on another device).
 */
export function upcomingCards(player, deckIds) {
  if (player?.deck?.length) return player.deck
  const left = player?.deckSize
  if (left == null || !deckIds?.length || left > deckIds.length) return []
  return deckIds.slice(deckIds.length - left).map(byId).filter(Boolean)
}
