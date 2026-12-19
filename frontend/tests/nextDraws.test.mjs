import test from 'node:test'
import assert from 'node:assert/strict'
import { load } from './bundle.mjs'

// The list of the next draws beside the battlefield (NextDraws)
const m = await load(`export { upcomingCards } from './utils/nextDraws.js'; export { CARD_OPTIONS } from './utils/constants.js'`)
const ids = m.CARD_OPTIONS.P1.slice(0, 15).map(c => c.id)

test('a local match shows the deck as it is, in order', () => {
  const deck = m.CARD_OPTIONS.P1.slice(3, 8)
  assert.deepEqual(m.upcomingCards({ deck, deckSize: null }, ids).map(c => c.id), deck.map(c => c.id))
})

test('online, the cards left are the end of the deck the player sent', () => {
  // 15 sent, 4 in the opening hand and 2 drawn since: the 7th card on is what comes
  assert.deepEqual(m.upcomingCards({ deck: [], deckSize: 9 }, ids).map(c => c.id), ids.slice(6))
})

test('nothing is guessed when the order is not known', () => {
  assert.deepEqual(m.upcomingCards({ deck: [], deckSize: 9 }, []), [])
  assert.deepEqual(m.upcomingCards({ deck: [], deckSize: 20 }, ids), [])
  assert.deepEqual(m.upcomingCards({ deck: [], deckSize: 0 }, ids), [])
})
