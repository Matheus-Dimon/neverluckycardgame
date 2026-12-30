/*
 * The scenario of docs/perf-animacoes.md, only with ?perf in the address (a chunk of its own, never
 * loaded otherwise): a local match with the board full (7 units per lane, both sides), the
 * legendary looks on both sides and a hand to play. scripts/perf/measure.mjs drives it in a headless
 * browser and reads the numbers. Nothing here touches the rules: it sets a state the reducer then
 * plays as usual. With &story=1 to 10 it is that chapter's match of the Story instead, from its toss on.
 */
import { CARD_OPTIONS, CHOSEN_POWERS, HEROES, HERO_PASSIVE_OPTIONS, HERO_POWER_OPTIONS } from './constants.js'
import { isSpell } from './cards.js'
import { CHAPTERS } from './story.js'
import { holograms } from '../holograms/index.js'
import { painters } from '../vfx/target.js'
import { presenter } from '../choreography/presenter.js'
import { director } from '../choreography/director.js'
import { STUDIO } from '../studio/flag.js'

const LOOKS = {
  mine: { skin: 'skin_mago_astral', frame: 'frame_solar' },
  theirs: { skin: 'skin_arqueiro_cinzas', frame: 'frame_coroa_cinzas' },
}

const DECK = 13 // cards still to draw: what the tutorial leaves when the player's first turn comes, filled before that or after

let serial = 0
let dealt = 3 // of the spells: the first ones are in the hand fill() gives
const unitOf = (card) => ({
  ...card, id: `${card.id}_perf${++serial}`, canAttack: true, hasAttacked: false,
  immuneFirstTurn: false, turnPlayed: 0, effects: card.effects || [],
})

function side(cards, lanes = 7) {
  const units = cards.filter(c => !isSpell(c))
  const melee = units.filter(c => c.type.lane === 'melee').slice(0, lanes).map(unitOf)
  const ranged = units.filter(c => c.type.lane === 'ranged').slice(0, lanes).map(unitOf)
  return { melee, ranged }
}

/** A power of any hero, by its id, wherever the tables keep it. */
function powerOf(id, among = [HERO_POWER_OPTIONS, HEROES]) {
  if (!among || typeof among !== 'object') return null
  if (among.id === id && among.effect) return among
  for (const inside of Object.values(among)) { const found = powerOf(id, inside); if (found) return found }
  return null
}

/** Pixi objects alive on the effects canvas (CombatFX + SpellFX share it). */
function pixiCount() {
  const stage = painters.current?.app?.stage
  if (!stage) return null
  let n = 0
  const walk = (o) => { n++; o.children?.forEach(walk) }
  walk(stage)
  return n - 1
}

/** How late each score's impact came, against what it says (ms): kept from the director's runs. */
const lateness = []
let played = 0
director.onPlay((run) => {
  played++
  const expected = run.cue.impactMs / run.speed
  const watch = setInterval(() => {
    if (!run.impacted) return
    clearInterval(watch)
    lateness.push(Math.round(run.impactedAt - run.started - expected))
  }, 16)
})

export function installPerfScenario(dispatch, getState) {
  window.__nlPerf = {
    /** The lateness of the impacts: how many, the median and the worst (ms). */
    choreo() {
      const sorted = [...lateness].sort((a, b) => a - b)
      return { runs: director.last ? played : 0, last: director.last?.cue?.id || null, impacts: sorted.length, medianLateMs: sorted[Math.floor(sorted.length / 2)] ?? null, worstLateMs: sorted.at(-1) ?? null }
    },
    /** The board full, the looks on, a hand of units and spells. fresh: as another match, so that nobody is seen to die or to come in. more: what else that match is (its mode, whose turn). */
    fill({ fresh = false, more = null } = {}) {
      const state = getState()
      const hand = [...CARD_OPTIONS.P1.filter(c => !isSpell(c)).slice(14, 17), ...CARD_OPTIONS.P1.filter(isSpell).slice(0, 3)]
        .map(c => ({ ...c, id: `${c.id}_perfhand${++serial}` }))
      dispatch({
        type: 'PERF_SCENARIO',
        payload: {
          ...(fresh ? { gameId: `perf${++serial}` } : null),
          gamePhase: 'PLAYING', turn: 1, turnCount: 6, tutorialMode: false, tutorialStep: 0, tutorialHighlights: [], tutorialMessage: null,
          isMultiplayer: false, challenge: null, gameOver: false, winner: null, selectedCardId: null,
          player1: { ...state.player1, hp: 30, mana: 10, maxMana: 10, armor: 0, hand, deck: state.player1.deck.slice(-DECK), field: side(CARD_OPTIONS.P1), usedHeroPowers: [] },
          player2: { ...state.player2, hp: 30, mana: 10, maxMana: 10, armor: 0, hand: [], field: side(CARD_OPTIONS.P2), usedHeroPowers: [] },
          ...more,
        },
      })
      holograms.setLooks(LOOKS)
      // The frames read from the board's sections (as useMatchLooks would set them)
      setTimeout(() => {
        document.querySelector('.board-bottom')?.setAttribute('data-frame', LOOKS.mine.frame)
        document.querySelector('.board-top, .board-section:not(.board-bottom)')?.setAttribute('data-frame', LOOKS.theirs.frame)
      }, 50)
    },
    /** After fill(): as crowded as the panels get, for scripts/campo/: both heroes with armour, four powers and two passives, eight cards in the hand. */
    crowd() {
      const { player1, player2 } = getState(), powers = (side) => HERO_POWER_OPTIONS[side].slice(0, CHOSEN_POWERS + 1), passives = (side) => HERO_PASSIVE_OPTIONS[side].slice(0, 2).map(p => p.id)
      const more = CARD_OPTIONS.P1.filter(c => !isSpell(c)).slice(3, 5).map(c => ({ ...c, id: `${c.id}_perfhand${++serial}` }))
      dispatch({ type: 'PERF_SCENARIO', payload: {
        player1: { ...player1, hp: 28, armor: 12, hand: [...player1.hand.slice(0, 6), ...more], heroPowers: powers('P1'), passiveSkills: passives('P1') },
        player2: { ...player2, hp: 27, armor: 15, handSize: 7, heroPowers: powers('P2'), passiveSkills: passives('P2') },
      } })
    },
    /** One card in the hand, with the mana for it: any of the game, by its id. Returns the id it has there. */
    give(cardId) {
      const { player1 } = getState(), card = [...CARD_OPTIONS.P1, ...CARD_OPTIONS.P2].find(c => c.id === cardId)
      const one = { ...card, id: `${card.id}_perfhand${++serial}` }
      dispatch({ type: 'PERF_SCENARIO', payload: { turn: 1, player1: { ...player1, mana: 10, maxMana: 10, hand: [one], usedHeroPowers: [] } } })
      return one.id
    },
    /** One power of any hero for the player, by its id, ready to be used. */
    empower(powerId) {
      const { player1 } = getState()
      dispatch({ type: 'PERF_SCENARIO', payload: { turn: 1, player1: { ...player1, mana: 10, maxMana: 10, heroPowers: [powerOf(powerId)], usedHeroPowers: [] } } })
    },
    /** The match of a chapter of the Story, with a setup ready made. */
    story(level) {
      dispatch({ type: 'PERF_SCENARIO', payload: {
        gameId: `perf${++serial}`, challenge: { level, story: true }, tutorialMode: false, tutorialStep: 0, tutorialHighlights: [], tutorialMessage: null, tutorialUILock: null,
        selectedHero: 'MAGE', selectedPassiveSkills: [], selectedDeckCards: CARD_OPTIONS.P1.slice(0, 20).map(c => c.id),
        selectedHeroPowers: HERO_POWER_OPTIONS.P1.slice(0, CHOSEN_POWERS).map(p => p.id),
      } })
      dispatch({ type: 'START_GAME' })
    },
    /** What the page would send for it. */
    act: (action) => dispatch(action),
    /** The next five spells in the hand, with the mana and the powers to use them. */
    deal() {
      const { player1 } = getState(), spells = CARD_OPTIONS.P1.filter(isSpell)
      const hand = Array.from({ length: 5 }, () => spells[dealt++ % spells.length]).map(c => ({ ...c, id: `${c.id}_perfhand${++serial}` }))
      dispatch({ type: 'PERF_SCENARIO', payload: { player1: { ...player1, mana: 10, maxMana: 10, hand, usedHeroPowers: [] } } })
    },
    state: getState,
    pixiCount,
    /** Who draws the field, and where the middle of a figure ('card:<id>', 'hero:player2') is seen on the page. */
    field: () => (presenter.current ? 'engine' : 'cards'),
    spot: (key) => holograms.bodyOf(key),
    engine: () => presenter.current?.figures.diagnostics(),
    /** What the engine draws where, on the page (CSS px): the figure of everyone and every number. For scripts/campo/. */
    drawn: () => presenter.current?.figures.drawn() || null,
    holograms: () => holograms.diagnostics(),
    isShown: (id) => holograms.has(id),
  }
  const chapter = Number(new URLSearchParams(window.location.search).get('story'))
  if (chapter >= 1 && chapter <= CHAPTERS) window.__nlPerf.story(chapter)
  // Only in the studio's own build: any scene its tools need (a hero about to fall)
  if (STUDIO) window.__nlPerf.set = (change) => dispatch({ type: 'PERF_SCENARIO', payload: change(getState()) })
}
