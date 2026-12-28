// The magic is what it says (choreography/cues/wonders.js, vfx/wonders.js, hooks/boardMagic.js): every spell, every power and
// every effect of a unit that comes in has a drawing of its own, and what falls from the sky is not thrown by a hand.
import assert from 'node:assert/strict'
import test from 'node:test'
import { load } from './bundle.mjs'

// No page: whoever asks it for a place is told there is none
globalThis.document ||= { hidden: false, querySelector: () => null, querySelectorAll: () => [] }
globalThis.window ||= { matchMedia: () => ({ matches: false }), addEventListener() {}, innerWidth: 1366, innerHeight: 768, dispatchEvent() {} }

const M = await load(`
export { AIMED, AREA, aimedOf, wonderCue } from './choreography/cues/wonders.js'
export { WONDERS } from './vfx/wonders.js'
export { CUES } from './choreography/cues/index.js'
export { resolveMove } from './choreography/resolver.js'
export { ARRIVALS, SIGN_OF, THEMES, castMagic, isGrand, playedOf, themeOf } from './hooks/boardMagic.js'
export { deathOf, noteArea } from './choreography/causes.js'
export { spellTarget, isSpell } from './utils/cards.js'
export { CARD_OPTIONS, HEROES } from './utils/constants.js'
export { sfx } from './utils/sfx.js'
`)
const cards = [...M.CARD_OPTIONS.P1, ...M.CARD_OPTIONS.P2], spells = cards.filter(M.isSpell), units = cards.filter(card => !M.isSpell(card))
const NOWHERE = { foes: [], own: [], came: [], all: [], healed: [], caster: null, rival: null, foeBox: null, ownBox: null, d: 0.2 }

test('every name in the tables is a wonder that comes and lands', () => {
  for (const [id, name] of [...Object.entries(M.AIMED).map(([id, { of }]) => [id, of]), ...Object.entries(M.AREA), ...Object.values(M.THEMES).map(t => ['theme', t.strike])]) {
    assert.ok(M.WONDERS[name]?.comes && M.WONDERS[name].lands && M.WONDERS[name].ramp, `${id}: ${name}`)
  }
})

test('every spell has a drawing of its own, and none of the aimed ones is a particle thrown by a hand', () => {
  for (const card of spells) {
    if (!M.spellTarget(card)) { assert.ok(M.castMagic(card.id, NOWHERE), `${card.id} ${card.name}`); continue }
    const id = M.resolveMove({ heroPowerEffect: 'damage', spellCardId: `${card.id}_x` }), cue = M.CUES[id]
    assert.equal(id, M.wonderCue(card.id), card.name)
    const ops = Object.values(cue.tracks).flat()
    assert.ok(ops.some(({ op, params }) => op === 'legacy.launch' && params.ownFlight), `${card.name} is thrown`)
    assert.ok(ops.some(({ op }) => op === 'wonder.comes') && ops.some(({ op, at }) => op === 'wonder.lands' && at === cue.impactMs), `${card.name} does not land with its result`)
  }
})

test('every effect of a unit shows as it comes in, and from 8 mana on each has a sign of its own', () => {
  for (const unit of units) {
    assert.ok(unit.effects?.length, unit.name)
    for (const { effect } of unit.effects) assert.ok(M.ARRIVALS[effect], `${unit.name}: ${effect}`)
    assert.ok(M.THEMES[M.themeOf(unit)], unit.name)
    assert.equal(!!M.SIGN_OF[unit.id], M.isGrand(unit), unit.name)
  }
  assert.equal(M.themeOf(units.find(u => u.id === 'p1_020')), 'thunder')
  assert.equal(M.themeOf(units.find(u => u.id === 'p2_023')), 'fire')
  assert.equal(M.themeOf(units.find(u => u.id === 'p2_005')), 'web')
})

test('only the one that came from the hand does what it does then', () => {
  const [a, b, raiser] = [{ id: 'a' }, { id: 'b' }, { id: 'c', effects: [{ effect: 'RAISE_FALLEN' }] }]
  assert.equal(M.playedOf([a, b], new Set(['b']), false), b)
  assert.equal(M.playedOf([a, b], new Set(), false), null)
  assert.equal(M.playedOf([a, raiser], new Set(), true), raiser)
})

test('nobody falls before what kills them lands', () => {
  M.noteArea('fire', 400)
  const death = M.deathOf('p2_004_z')
  assert.ok(death.wait > 350 && death.wait <= 400, `${death.wait}`)
  assert.ok(death.stays > death.wait + 300)
})

test('the voices begin well below the rest', () => {
  assert.ok(M.sfx.settings.voice.volume <= 0.35)
})
