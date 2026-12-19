import test from 'node:test'
import assert from 'node:assert/strict'
import { load } from './bundle.mjs'

// What the tooltip of a card shows (CardTooltip): every effect has a description, and an English one
const m = await load(`export { CARD_OPTIONS, CARD_EFFECTS } from './utils/constants.js'; export { TOKENS } from './utils/cards.js'; export { gameText } from './utils/gameText.js'`)

test('every effect of every card is described, in Portuguese and in English', () => {
  const missing = []
  const cards = [...m.CARD_OPTIONS.P1, ...m.CARD_OPTIONS.P2, m.TOKENS.P1, m.TOKENS.P2]
  const effects = [...cards.flatMap(c => (c.effects || []).map(e => [c.id, e])), ...Object.entries(m.CARD_EFFECTS)]
  for (const [where, effect] of effects) {
    if (!effect) continue
    if (!effect.description) missing.push(`${where}: no description`)
    else if (m.gameText('en', effect.description) === effect.description) missing.push(`${where}: ${effect.description}`)
  }
  assert.deepEqual(missing, [])
})
