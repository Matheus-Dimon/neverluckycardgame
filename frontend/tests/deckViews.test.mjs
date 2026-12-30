import test from 'node:test'
import assert from 'node:assert/strict'
import { load } from './bundle.mjs'
import { averageMana, deckRuns, manaCurve, startSlot, typeCounts } from '../src/utils/deckStats.js'
import { EFFECT_GROUPS, groupCounts, groupOfEffect, hasGroup } from '../src/utils/effectGroups.js'

const m = await load(`
  export { CARD_OPTIONS, UNIT_TYPES } from './utils/cards.js'
  export { EFFECTS } from './components/icons.jsx'
  export { default as translations } from './utils/translations.js'
`)
const pool = m.CARD_OPTIONS.P1

test('every effect in the pool is in exactly one group, named in both languages', () => {
  for (const effect of new Set(pool.flatMap(c => c.effects.map(e => e.effect)))) {
    assert.equal(EFFECT_GROUPS.filter(g => g.effects.includes(effect)).length, 1, effect)
    for (const lang of ['pt', 'en']) assert.ok(m.translations[lang].setup.effectNames[groupOfEffect(effect)], `${lang} ${effect}`)
  }
  for (const group of EFFECT_GROUPS) {
    assert.ok(m.EFFECTS[group.icon], group.id)
    for (const lang of ['pt', 'en']) assert.ok(m.translations[lang].setup.effectNames[group.id], `${lang} ${group.id}`)
  }
})

test('a card counts once for each group it has', () => {
  const card = { effects: [{ effect: 'HEAL_TARGET' }, { effect: 'HEAL_ALL_ALLIES' }, { effect: 'TAUNT' }] }
  assert.deepEqual(groupCounts([card]).map(g => [g.id, g.count]), [['taunt', 1], ['heal', 1]])
  assert.ok(hasGroup(card, 'heal') && !hasGroup(card, 'draw') && !hasGroup({}, 'heal'))
})

test('the curve, the classes and the average of a deck', () => {
  const deck = [pool[0], pool[0], pool[1]]
  assert.equal(manaCurve(deck).length, 10)
  assert.equal(manaCurve(deck)[0].count, 3)
  assert.equal(averageMana(deck), 1)
  assert.equal(averageMana([]), 0)
  assert.deepEqual(typeCounts(deck, m.UNIT_TYPES), { WARRIOR: 2, ARCHER: 1, CLERIC: 0, SPELL: 0 })
})

test('only neighbouring copies are joined, so the draw order stays true', () => {
  const [a, b] = pool
  assert.deepEqual(deckRuns([a, a, b, a]).map(r => [r.card.id, r.count]), [[a.id, 2], [b.id, 1], [a.id, 1]])
})

test('which slot the gallery opens on', () => {
  const presets = [{ slot: 2 }, { slot: 3 }]
  assert.equal(startSlot([1, 2, 3], presets, null), 2)
  assert.equal(startSlot([1, 2, 3], presets, 3), 3)
  assert.equal(startSlot([1, 2, 3], presets, 9), 2)
  assert.equal(startSlot([1, 2, 3], [], null), 1)
  assert.equal(startSlot([1, 2, 3], presets, 3, { preferEmpty: true }), 1)
  assert.equal(startSlot([1, 2, 3], presets, 2, { usable: p => p.slot === 3 }), 3)
})
