import test from 'node:test'
import assert from 'node:assert/strict'
import { load } from './bundle.mjs'

// What the tooltip of a card shows (CardTooltip): every effect has a description, and an English one
const m = await load(`export { CARD_OPTIONS, CARD_EFFECTS, HEROES } from './utils/constants.js'; export { TOKENS } from './utils/cards.js'; export { gameText } from './utils/gameText.js'`)

test('the legal pages and "how to play" say the same in both languages, and the rules of today', async () => {
  const { LEGAL, ABOUT, DECK_MIN, DECK_MAX, TALENT_POINTS, STARTING_HP, MAX_MANA, INITIAL_HAND, MAX_LANE_SIZE } = await load(`export { LEGAL } from './utils/legalTexts.js'
export { ABOUT } from './utils/aboutTexts.js'
export { DECK_MIN, DECK_MAX, STARTING_HP, MAX_MANA } from './utils/constants.js'
export { TALENT_POINTS } from './utils/talents.js'
export { INITIAL_HAND, MAX_LANE_SIZE } from './utils/rules.js'`)
  const shape = sections => sections.map(s => [s.title.match(/^\d*/)[0], s.body.length, s.body.filter(p => p.startsWith('TODO')).length])
  for (const kind of ['terms', 'privacy']) {
    assert.deepEqual(shape(LEGAL.pt[kind]), shape(LEGAL.en[kind]), kind)
    LEGAL.pt[kind].forEach((s, i) => assert.ok(s.title.startsWith(`${i + 1}. `), s.title))
  }
  assert.deepEqual(shape(ABOUT.pt.sections), shape(ABOUT.en.sections))
  const pt = ABOUT.pt.sections.flatMap(s => s.body).join(' ')
  for (const said of [`de ${DECK_MIN} a ${DECK_MAX} cartas`, `${TALENT_POINTS} pontos`, `${STARTING_HP} de vida`, `até ${MAX_MANA}.`, `${INITIAL_HAND} cartas`, `até ${MAX_LANE_SIZE} unidades`]) {
    assert.ok(pt.includes(said), said)
  }
})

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

test('every hero power of the ends of the paths has an English name and description', () => {
  const missing = m.HEROES.flatMap(hero => hero.specials).flatMap(power =>
    [power.name, power.description].filter(text => m.gameText('en', text) === text))
  assert.deepEqual(missing, [])
})
