import test from 'node:test'
import assert from 'node:assert/strict'
import { load } from './bundle.mjs'

// The list of the next draws beside the battlefield (NextDraws)
const m = await load(`
  export { upcomingCards } from './utils/nextDraws.js'
  export { multiplayerView } from './utils/onlineMatch.js'
  export { reducer } from './context/GameContext.jsx'
  export { CARD_OPTIONS, HERO_POWER_OPTIONS } from './utils/constants.js'
`)
const ids = m.CARD_OPTIONS.P1.slice(0, 15).map(c => c.id)
const catalogId = (card) => card.id.slice(0, 6)

test('in a local match, what is drawn each turn is the first card of the list', () => {
  let state = m.reducer(undefined, { type: 'APPLY_PRESET', payload: {
    hero: 'warrior', passiveSkills: [], deckCards: ids, heroPowers: m.HERO_POWER_OPTIONS.P1.slice(0, 3).map(p => p.id),
  } })
  state = m.reducer(m.reducer(state, { type: 'START_GAME' }), { type: 'CHOOSE_TURN', payload: { playsFirst: true } })
  for (let i = 0; i < 6; i++) {
    const [next, ...rest] = m.upcomingCards(state.player1).map(c => c.id)
    state = m.reducer(m.reducer(state, { type: 'END_TURN' }), { type: 'END_TURN' })
    assert.equal(catalogId(state.player1.hand.at(-1)), next)
    assert.deepEqual(m.upcomingCards(state.player1).map(c => c.id), rest)
  }
})

test('online, the list is the one the server sends, even with a saved deck or a match picked up again', () => {
  const side = (more) => ({ hero: null, talents: [], hand: [], meleeField: [], rangedField: [], heroPowers: [], ...more })
  const game = { id: 1, gamePhase: 'PLAYING', turn: 'PLAYER1',
    player1State: side({ deckSize: 9, nextDraws: ids.slice(6) }), player2State: side({ deckSize: 9 }) }
  const view = m.multiplayerView(game, 'player1')
  assert.deepEqual(m.upcomingCards(view.player1).map(c => c.id), ids.slice(6))
  assert.deepEqual(m.upcomingCards(view.player2), []) // the opponent's is never told
})

test('nothing is shown when there is no deck to tell', () => {
  assert.deepEqual(m.upcomingCards({ deck: [], deckSize: 9 }), [])
  assert.deepEqual(m.upcomingCards({ deck: [], deckSize: 0, nextDraws: [] }), [])
  assert.deepEqual(m.upcomingCards(undefined), [])
})
