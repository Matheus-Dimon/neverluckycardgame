// Each saved deck has its own talent tree, chosen only in the editing of the deck
import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync, readdirSync } from 'node:fs'
import { load } from './bundle.mjs'

const m = await load(`
  export { reducer } from './context/GameContext.jsx'
  export { CARD_OPTIONS } from './utils/constants.js'
  export { deckBuild, defaultBuild, encodeBuild } from './utils/talents.js'
`)
const run = (state, ...actions) => actions.reduce((now, [type, payload]) => m.reducer(now, { type, payload }), state)
const start = m.reducer(undefined, { type: '@@test' })
const deck = (slot, hero, talents) => ({
  slot, name: `Deck ${slot}`, hero, talents,
  passiveSkills: ['passive_hp_boost', 'passive_atk_boost', 'passive_mana_regen'],
  deckCards: m.CARD_OPTIONS.P1.slice(0, 15).map(card => card.id),
  heroPowers: ['p1_fireblast', 'p1_armor', 'p1_draw'],
})
const one = deck(1, 'WARRIOR', ['w_u1a:1']), two = deck(2, 'WARRIOR', ['w_d1a:1'])

test('two decks of the same hero go into the match each with its own tree', () => {
  for (const [played, build] of [[one, { w_u1a: 1 }], [two, { w_d1a: 1 }], [deck(3, 'WARRIOR', []), {}]])
    assert.deepEqual(run(start, ['APPLY_PRESET', played], ['START_GAME']).player1.build, build)
})

test('the same tree goes on between the matches of the Challenge', () => {
  let state = run(start, ['START_CHALLENGE', { level: 1, newLoadout: true }], ['APPLY_PRESET', two], ['START_GAME'], ['GO_TO_CHALLENGE'])
  state = run(state, ['START_CHALLENGE', { level: 2 }])
  assert.deepEqual(state.player1.build, { w_d1a: 1 })
})

test('a setup made on the spot plays with the ready tree of its hero', () => {
  const { slot, name, talents, ...rest } = one
  const state = run(start, ['GO_TO_PASSIVE_SKILLS'], ['CREATE_NEW_LOADOUT'], ['SET_SELECTED_HERO', 'MAGE'], ['CONFIRM_HERO'],
    ['SET_SELECTED_PASSIVE_SKILLS', rest.passiveSkills], ['SET_SELECTED_DECK_CARDS', rest.deckCards], ['SET_SELECTED_HERO_POWERS', rest.heroPowers], ['START_GAME'])
  assert.deepEqual(state.player1.build, m.defaultBuild('MAGE'))
})

test('editing opens with the tree of the deck, and another hero starts from an empty one', () => {
  let state = run(start, ['EDIT_PRESET', one])
  assert.deepEqual(state.selectedTalents, { w_u1a: 1 })
  assert.equal(state.talentsChosen, false)
  state = run(state, ['SET_SELECTED_HERO', 'WARRIOR']) // the same one: nothing is lost
  assert.deepEqual(state.selectedTalents, { w_u1a: 1 })
  assert.deepEqual(run(state, ['SET_SELECTED_HERO', 'MAGE']).selectedTalents, {})

  const only = run(start, ['EDIT_PRESET', { ...one, at: 'talents' }])
  assert.ok(only.heroChosen && !only.talentsChosen)
  const look = run(start, ['EDIT_PRESET', { ...one, at: 'look' }])
  assert.ok(look.heroChosen && look.talentsChosen)
  assert.deepEqual(look.selectedTalents, { w_u1a: 1 })
  assert.equal(look.gamePhase, 'DECK_LOOK')
  // One still short of powers asks for them first, and only then shows the look
  const short = run(start, ['EDIT_PRESET', { ...one, heroPowers: one.heroPowers.slice(1), at: 'look' }])
  assert.equal(short.gamePhase, 'HERO_POWER_OPTIONS')
  assert.equal(run(short, ['CONFIRM_POWERS']).gamePhase, 'HERO_POWER_OPTIONS')
  assert.equal(run(short, ['SET_SELECTED_HERO_POWERS', one.heroPowers], ['CONFIRM_POWERS']).gamePhase, 'DECK_LOOK')
})

test('the powers of a deck are followed by its look; those of a match made on the spot are not', () => {
  assert.equal(run(start, ['EDIT_PRESET', one], ['CONFIRM_POWERS']).gamePhase, 'DECK_LOOK')
  const spot = run(start, ['GO_TO_PASSIVE_SKILLS'], ['CREATE_NEW_LOADOUT'], ['SET_SELECTED_HERO_POWERS', one.heroPowers])
  assert.equal(run(spot, ['CONFIRM_POWERS']), spot)
})

test('a tree that breaks the rules, or of another hero, counts as an empty one', () => {
  for (const talents of [['w_u5a:1'], ['m_d1a:1'], ['lixo'], null, undefined]) assert.deepEqual(m.deckBuild({ hero: 'WARRIOR', talents }), {})
  assert.deepEqual(m.deckBuild({ hero: 'MAGE', talents: m.encodeBuild(m.defaultBuild('MAGE')) }), m.defaultBuild('MAGE'))
})

test('the tree is drawn by the editing of a deck and, for the points won there, by the Dungeon; nowhere else', () => {
  const users = ['components', 'screens'].flatMap(dir => readdirSync(new URL(`../src/${dir}`, import.meta.url), { recursive: true })
    .filter(file => file.endsWith('.jsx') && /from '.*TalentTree(\.jsx)?'/.test(readFileSync(new URL(`../src/${dir}/${file.replaceAll('\\', '/')}`, import.meta.url), 'utf8'))))
  assert.deepEqual(users.sort(), ['RoguePage.jsx', 'TalentSetup.jsx'])
})
