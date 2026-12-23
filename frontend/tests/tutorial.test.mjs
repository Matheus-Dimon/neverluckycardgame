// The tutorial's second half, played on the real reducer: every step asks for something the setup
// screens can do, in an order that never leaves the player stuck, and ends with a setup that is valid.
import test from 'node:test'
import assert from 'node:assert/strict'
import { load } from './bundle.mjs'

const m = await load(`
  export { reducer } from './context/GameContext.jsx'
  export { CHAPTERS, SETUP_CHAPTER } from './utils/tutorialChapters.js'
  export { CURVE, completeDeck, deckChecklist } from './utils/tutorialSetup.js'
  export { HEROES, CARD_OPTIONS, HERO_PASSIVE_OPTIONS, HERO_POWER_OPTIONS } from './utils/constants.js'
  export { TREES, TALENT_POINTS, changeRank, defaultBuild, spent, validBuild } from './utils/talents.js'
`)
const steps = m.CHAPTERS.slice(m.SETUP_CHAPTER).flatMap(chapter => chapter.steps)
const mana = (id) => m.CARD_OPTIONS.P1.find(card => card.id === id).mana
const begin = () => m.reducer(m.reducer(undefined, { type: '@@test' }), { type: 'START_TUTORIAL_SETUP' })

test('every lesson is written in both languages, and the fight comes before the setup', () => {
  assert.ok(m.SETUP_CHAPTER > 0)
  for (const { title, steps } of m.CHAPTERS) {
    for (const text of [title, ...steps.flatMap(step => [step.title, step.text, ...(step.type === 'do' ? [step.hint] : [])])]) {
      assert.ok(text.pt && text.en, JSON.stringify(text))
      assert.doesNotMatch(text.pt + text.en, /undefined|NaN/)
    }
  }
})

test('a player who does what each step asks, with any hero, walks out with a whole setup', () => {
  for (const hero of m.HEROES) {
    let state = begin()
    const act = (type, payload) => { state = m.reducer(state, { type, payload }) }
    const note = (payload) => act('TUTORIAL_NOTE', payload)
    const build = {}
    // Only a click that adds points: another talent of the same row just swaps places with the one taken
    const put = (node) => { const next = m.changeRank(hero.id, build, node.id, 1); if (!next || m.spent(hero.id, next) <= m.spent(hero.id, build)) return false; for (const id of Object.keys(build)) delete build[id]; Object.assign(build, next); return true }
    const nodes = m.TREES[hero.id].nodes
    const confirm = { HERO: () => act('CONFIRM_HERO') }
    // What the player does at each 'do' step, in order
    const acts = [
      () => act('SET_SELECTED_HERO', hero.id),
      () => note({ tree: true }),
      () => { while (m.spent(hero.id, build) < 2) assert.ok(nodes.filter(n => n.tier === 1).some(put)); note({ build: { ...build } }) },
      () => { assert.ok(nodes.filter(n => n.tier === 2).some(put)); note({ build: { ...build } }) },
      () => { while (m.spent(hero.id, build) < m.TALENT_POINTS) assert.ok(nodes.some(put), 'a dead end'); note({ build: { ...build }, tree: false }) },
      confirm.HERO,
      () => { act('SET_SELECTED_PASSIVE_SKILLS', m.HERO_PASSIVE_OPTIONS.P1.slice(0, 3).map(p => p.id)); act('GO_TO_DECK_SETUP') },
      () => act('SET_SELECTED_DECK_CARDS', m.CARD_OPTIONS.P1.filter(card => card.mana <= 2).slice(0, 3).map(card => card.id)),
      () => act(steps.find(step => step.helper).helper.action(state).type, steps.find(step => step.helper).helper.action(state).payload),
      () => act('SET_SELECTED_DECK_CARDS', [...state.selectedDeckCards]),
      () => act('GO_TO_HERO_POWER_OPTIONS'),
      () => act('SET_SELECTED_HERO_POWERS', m.HERO_POWER_OPTIONS.P1.slice(0, 3).map(p => p.id)),
      () => note({ ready: true }),
    ]
    const asked = steps.filter(step => step.type === 'do')
    assert.equal(acts.length, asked.length)
    asked.forEach((step, i) => {
      const before = state
      assert.ok(!step.done(state, before), `${step.title.en}: done before it is asked`)
      acts[i]()
      assert.ok(step.done(state, before), `${step.title.en}: not seen as done`)
    })
    assert.equal(state.gamePhase, 'HERO_POWER_OPTIONS')
    assert.ok(state.selectedDeckCards.length >= 15 && state.selectedDeckCards.length <= 20)
  }
})

test('each screen ends in a step that lets its button work', () => {
  const confirming = steps.filter(step => step.confirms)
  assert.equal(confirming.length, 4)
  assert.ok(steps.at(-1).confirms)
})

test('"complete it for me" gives a legal deck on the curve, whatever was chosen before', () => {
  const pool = m.CARD_OPTIONS.P1
  const cheap = pool.filter(card => card.mana <= 2), dear = pool.filter(card => card.mana >= 7)
  const copies = (cards, size) => cards.flatMap(card => [card.id, card.id, card.id]).slice(0, size)
  for (const chosen of [[], copies(cheap, 3), copies(cheap, 20), copies(dear, 20), copies([...cheap.slice(0, 3), ...dear], 18)]) {
    const deck = m.completeDeck(chosen)
    assert.ok(deck.length >= 15 && deck.length <= 20, `${deck.length} cards`)
    assert.ok(m.deckChecklist(deck).every(({ now, need }) => now >= need))
    for (const id of deck) assert.ok(deck.filter(x => x === id).length <= 3)
    assert.deepEqual(deck.map(mana), deck.map(mana).sort((a, b) => a - b))
  }
})

test('outside the tutorial nothing of it is left', () => {
  const state = m.reducer(begin(), { type: 'GO_TO_START_MENU' })
  assert.equal(state.tutorialSetup, null)
  assert.equal(state.tutorialMode, false)
  assert.equal(m.reducer(state, { type: 'TUTORIAL_NOTE', payload: { ready: true } }), state)
})
