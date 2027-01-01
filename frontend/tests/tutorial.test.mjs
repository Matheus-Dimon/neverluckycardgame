// The tutorial of the menu, played on the real reducer: from the saved decks page, every step asks for
// something the screens can do, in an order that never leaves the player stuck; the deck is saved and
// the training duel starts with it.
import test from 'node:test'
import assert from 'node:assert/strict'
import { load } from './bundle.mjs'

const m = await load(`
  export { reducer } from './context/GameContext.jsx'
  export { CHAPTERS } from './utils/tutorialChapters.js'
  export { CURVE, completeDeck, deckChecklist } from './utils/tutorialSetup.js'
  export { HEROES, CARD_OPTIONS, HERO_PASSIVE_OPTIONS, HERO_POWER_OPTIONS } from './utils/constants.js'
  export { TREES, TALENT_POINTS, changeRank, encodeBuild, spent } from './utils/talents.js'
`)
const deckSteps = m.CHAPTERS.filter(chapter => !chapter.duel).flatMap(chapter => chapter.steps)
const duelSteps = m.CHAPTERS.filter(chapter => chapter.duel).flatMap(chapter => chapter.steps)
const mana = (id) => m.CARD_OPTIONS.P1.find(card => card.id === id).mana
const begin = () => m.reducer(m.reducer(undefined, { type: '@@test' }), { type: 'START_TUTORIAL_GUIDE' })

test('every lesson is written in both languages, and the deck comes before the duel', () => {
  assert.ok(deckSteps.length && duelSteps.length)
  assert.ok(m.CHAPTERS.findIndex(chapter => chapter.duel) > m.CHAPTERS.findLastIndex(chapter => !chapter.duel))
  for (const { title, steps } of m.CHAPTERS) {
    for (const text of [title, ...steps.flatMap(step => [step.title, step.text, ...(step.type === 'do' ? [step.hint] : [])])]) {
      assert.ok(text.pt && text.en, JSON.stringify(text))
      assert.doesNotMatch(text.pt + text.en, /undefined|NaN/)
    }
  }
  for (const step of m.CHAPTERS.flatMap(chapter => chapter.steps).filter(step => step.type === 'do'))
    assert.ok(step.done || step.watchFor, step.title.en)
})

test('it starts on the saved decks page, from the menu', () => {
  const state = begin()
  assert.equal(state.gamePhase, 'PRESETS')
  assert.ok(state.tutorialGuide && state.tutorialMode)
})

test('a player who does what each step asks, with any hero, saves a whole deck and duels with it', () => {
  for (const hero of m.HEROES) {
    let state = begin()
    const act = (type, payload) => { state = m.reducer(state, { type, payload }) }
    const plant = () => act('SET_SELECTED_TALENTS', { ...build })
    const build = {}
    // Only a click that adds points: another talent of the same row just swaps places with the one taken
    const put = (node) => { const next = m.changeRank(hero.id, build, node.id, 1); if (!next || m.spent(hero.id, next) <= m.spent(hero.id, build)) return false; for (const id of Object.keys(build)) delete build[id]; Object.assign(build, next); return true }
    const nodes = m.TREES[hero.id].nodes
    const helper = deckSteps.find(step => step.helper).helper
    let saved = null
    // What the player does at each 'do' step, in order
    const acts = [
      () => act('EDIT_PRESET', { slot: 1 }),
      () => act('SET_SELECTED_HERO', hero.id),
      () => act('CONFIRM_HERO'),
      () => { while (m.spent(hero.id, build) < 2) assert.ok(nodes.filter(n => n.tier === 1).some(put)); plant() },
      () => { assert.ok(nodes.filter(n => n.tier === 2).some(put)); plant() },
      () => { while (m.spent(hero.id, build) < m.TALENT_POINTS) assert.ok(nodes.some(put), 'a dead end'); plant() },
      () => act('CONFIRM_TALENTS'),
      () => { act('SET_SELECTED_PASSIVE_SKILLS', m.HERO_PASSIVE_OPTIONS.P1.slice(0, 3).map(p => p.id)); act('GO_TO_DECK_SETUP') },
      () => act('SET_SELECTED_DECK_CARDS', m.CARD_OPTIONS.P1.filter(card => card.mana <= 2).slice(0, 3).map(card => card.id)),
      () => act(helper.action(state).type, helper.action(state).payload),
      () => act('SET_SELECTED_DECK_CARDS', [...state.selectedDeckCards]),
      () => act('GO_TO_HERO_POWER_OPTIONS'),
      () => act('SET_SELECTED_HERO_POWERS', m.HERO_POWER_OPTIONS.P1.slice(0, 3).map(p => p.id)),
      () => act('CONFIRM_POWERS'),
      // What LookSetup does once the server has kept the deck
      () => {
        saved = { slot: 1, hero: state.selectedHero, talents: m.encodeBuild(state.selectedTalents), passiveSkills: state.selectedPassiveSkills, deckCards: state.selectedDeckCards, heroPowers: state.selectedHeroPowers }
        act('TUTORIAL_TO_LOADOUT')
      },
      // LoadoutChoice, with the deck just saved
      () => { act('APPLY_PRESET', saved); act('START_GAME') },
      () => { act('CHOOSE_TURN', { playsFirst: true }); act('START_FIRST_TURN') },
    ]
    const asked = deckSteps.filter(step => step.type === 'do')
    assert.equal(acts.length, asked.length)
    asked.forEach((step, i) => {
      const before = state
      assert.ok(!step.done(state, before), `${step.title.en}: done before it is asked`)
      acts[i]()
      assert.ok(step.done(state, before), `${step.title.en}: not seen as done`)
    })
    assert.ok(saved.deckCards.length >= 15 && saved.deckCards.length <= 20)
    assert.equal(state.gamePhase, 'PLAYING')
    assert.equal(state.player1.hero, hero.id)
    assert.deepEqual(state.player1.build, build)
    assert.equal(state.tutorialSetup, null)
    assert.equal(state.player2.hp, 20)
    assert.ok(state.player2.deck.every(card => card.mana <= 3))

    // The last lesson waits for the end of the match
    const last = duelSteps.at(-1)
    assert.ok(!last.done(state, state))
    act('SURRENDER')
    assert.ok(last.done(state, state))
  }
})

test('each setup screen ends in a step that lets its button work', () => {
  const setupSteps = m.CHAPTERS.filter(chapter => chapter.setup).flatMap(chapter => chapter.steps)
  assert.equal(setupSteps.filter(step => step.confirms).length, 6)
  assert.ok(setupSteps.at(-1).confirms)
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
  for (const leave of [{ type: 'GO_TO_START_MENU' }, { type: 'END_TUTORIAL', payload: 'menu' }, { type: 'END_TUTORIAL', payload: 'duel' }]) {
    const state = m.reducer(begin(), leave)
    assert.equal(state.tutorialSetup, null)
    assert.equal(state.tutorialMode, false)
    assert.equal(state.tutorialGuide, false)
    assert.equal(m.reducer(state, { type: 'TUTORIAL_NOTE', payload: { ready: true } }), state)
  }
  assert.equal(m.reducer(begin(), { type: 'END_TUTORIAL', payload: 'duel' }).gamePhase, 'PASSIVE_SKILLS')
})

test('a deck being edited keeps the look chosen for it', () => {
  let state = m.reducer(undefined, { type: '@@test' })
  state = m.reducer(state, { type: 'EDIT_PRESET', payload: { slot: 2, looks: ['BOARD=board_solar'] } })
  assert.deepEqual(state.presetEdit.looks, ['BOARD=board_solar'])
  state = m.reducer(state, { type: 'SET_PRESET_LOOKS', payload: ['CARD_FRAME=frame_solar'] })
  assert.deepEqual(state.presetEdit.looks, ['CARD_FRAME=frame_solar'])
  assert.equal(m.reducer(state, { type: 'GO_TO_PRESETS' }).presetEdit, null)
})
