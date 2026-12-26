// Plays matches against the computer with nobody at the screen: the game's own reducer, the rivals'
// own brain (ai.js) and, on the player's side, the same brain at the level of each PLAYER below.
const store = new Map()
globalThis.localStorage = { getItem: k => store.get(k) ?? null, setItem: (k, v) => store.set(k, String(v)), removeItem: k => store.delete(k) }

export const SOURCE = `
  export { reducer } from './context/GameContext.jsx'
  export { planTurn } from './utils/ai.js'
  export * as rogue from './utils/rogue.js'
  export { boonOf } from './utils/boons.js'
  export { rivalIn } from './utils/rivals.js'
  export { TREES, changeRank, decodeBuild, defaultBuild, saveBuild, spent } from './utils/talents.js'
  export { CARD_OPTIONS, HERO_POWER_OPTIONS, HERO_PASSIVE_OPTIONS, HEROES } from './utils/constants.js'
`

// skill: how they play (SKILLS in ai.js). talents: whether they have filled the hero's tree.
export const PLAYERS = {
  novice: { skill: 1, talents: false },
  regular: { skill: 2, talents: true },
  strong: { skill: 3, talents: true },
}
const MAX_TURNS = 80 // a match with no end counts as lost

const random = (seed) => () => { // mulberry32: the same seed, the same setup
  seed = (seed + 0x6D2B79F5) | 0
  let t = Math.imul(seed ^ (seed >>> 15), 1 | seed)
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296
}
const pick = (list, count, next) => {
  const left = [...list], taken = []
  while (taken.length < count && left.length) taken.push(left.splice(Math.floor(next() * left.length), 1)[0])
  return taken
}

/** A setup somebody could have: any hero, passives and powers, and a deck with a sensible curve. */
export function setupOf(m, seed) {
  const next = random(seed * 7919 + 13)
  const cards = m.CARD_OPTIONS.P1
  const between = (from, to, count) => pick(cards.filter(c => c.mana >= from && c.mana <= to), count, next)
  const deck = [...between(1, 1, 3), ...between(2, 2, 3), ...between(3, 3, 3), ...between(4, 4, 2), ...between(5, 5, 2), ...between(6, 6, 2), ...between(7, 10, 2)]
  return {
    hero: m.HEROES[seed % m.HEROES.length].id,
    passives: pick(m.HERO_PASSIVE_OPTIONS.P1, 3, next).map(p => p.id),
    powers: pick(m.HERO_POWER_OPTIONS.P1, 3, next).map(p => p.id),
    deck: deck.sort((a, b) => a.mana - b.mana).map(c => c.id),
    first: next() < 0.5,
  }
}

/**
 * A deck saved by a real account, in place of a drawn one: the file has what the game's server answers,
 * { "presets": [GET /api/presets], "talents": GET /api/talents }. The seed picks the deck and who starts.
 */
export function savedSetupOf(m, saved, seed) {
  const preset = saved.presets[(seed - 1) % saved.presets.length]
  return {
    hero: preset.hero, passives: preset.passiveSkills, powers: preset.heroPowers, deck: preset.deckCards,
    build: m.decodeBuild(saved.talents?.[preset.hero]), first: random(seed * 7919 + 13)() < 0.5, name: preset.name,
  }
}

async function play(m, start, skill, first, hp, rivalSkill) {
  let state = m.reducer(start, { type: 'CHOOSE_TURN', payload: { playsFirst: first } })
  if (hp) state = { ...state, player2: { ...state.player2, hp } }
  state = m.reducer(state, { type: 'START_FIRST_TURN' })
  rivalSkill = rivalSkill || m.rivalIn(start.challenge).skill
  while (!state.gameOver && state.turnCount < MAX_TURNS) {
    const side = state.turn === 1 ? 'player1' : 'player2'
    const plan = await m.planTurn(state, m.reducer, side === 'player1' ? skill : rivalSkill, side)
    for (const move of plan) {
      state = { ...m.reducer(state, move), gameLog: [] }
      if (state.gameOver) break
    }
    if (!state.gameOver) state = m.reducer(state, { type: 'END_TURN' })
  }
  return state
}

/** One match of the Challenge or of the Story. hp: another life for the rival, to look for the right one (scale: his life times this). */
export async function fight(m, { mode, level, player, seed, hp, scale, saved, rivalSkill }) {
  store.clear()
  const { skill, talents } = PLAYERS[player]
  const setup = saved ? savedSetupOf(m, saved, seed) : setupOf(m, seed)
  if (saved) m.saveBuild(setup.hero, setup.build)
  else if (talents) m.saveBuild(setup.hero, m.defaultBuild(setup.hero))
  let state = m.reducer(m.reducer(undefined, { type: '@@simulation' }), { type: 'APPLY_PRESET', payload: {
    hero: setup.hero, passiveSkills: setup.passives, deckCards: setup.deck, heroPowers: setup.powers,
  } })
  state = m.reducer(state, { type: 'START_CHALLENGE', payload: { level, story: mode === 'story' } })
  const end = await play(m, state, skill, setup.first, hp || (scale && Math.round(m.rivalIn(state.challenge).hp * scale)), rivalSkill)
  return { won: end.winner === 'player1', rounds: Math.ceil(end.turnCount / 2) }
}

/** A run of the Dungeon, until it is lost or `last` floors are won. scale: the rivals' life times this. */
export async function descend(m, { player, seed, last = 40, scale = 1, saved, rivalSkill }) {
  store.clear()
  const { skill, talents } = PLAYERS[player]
  const setup = saved ? savedSetupOf(m, saved, seed) : setupOf(m, seed)
  let run = { ...m.rogue.newRun({ ...setup, build: saved ? setup.build : talents ? m.defaultBuild(setup.hero) : {} }), offline: true }
  let rounds = 0
  while (run.floor <= last) {
    m.rogue.saveRun(run)
    const start = m.reducer(m.reducer(undefined, { type: '@@simulation' }), { type: 'START_ROGUE', payload: { run } })
    const hp = Math.round(m.rivalIn(start.challenge).hp * scale)
    const end = await play(m, start, skill, setup.first, hp, rivalSkill)
    rounds += end.turnCount / 2
    const { run: after } = await m.rogue.finishFloor(run, { won: end.winner === 'player1', life: end.player1.hp, rounds: 1, fullHp: start.challenge.fullHp })
    run = after
    if (run.over) break
    run = spend(m, run, seed)
  }
  return { floors: run.floor - 1, rounds: Math.round(rounds) }
}

/**
 * The one reward and the talent point of the floor, as somebody careful takes them: rest when badly
 * hurt, any relic, and otherwise an improvement and a forging in turns.
 */
function spend(m, run, seed) {
  const { boons, spoils } = run.reward
  const relics = boons.some(id => m.boonOf(id).kind === 'relic')
  const index = (type) => spoils.findIndex(s => s.type === type)
  const build = { ...run.build }
  const points = m.rogue.talentPoints(run.hero, run.floor)
  let next
  if (run.wounds > 12 && index('rest') >= 0) next = m.rogue.takeSpoil(run, index('rest'))
  else if (boons.length && (relics || run.floor % 2 === 0)) next = m.rogue.takeBoon(run, boons[(seed + run.floor) % boons.length])
  else if (index('forge') >= 0) next = m.rogue.takeSpoil(run, index('forge'), m.rogue.forgeable(run)[Math.min(3, m.rogue.forgeable(run).length - 1)])
  else next = m.rogue.takeSpoil(run, 0)
  return grow(m, next, build, points)
}

function grow(m, run, build, points) {
  for (const { id } of m.TREES[run.hero].nodes) {
    const after = m.changeRank(run.hero, build, id, 1, points)
    if (after && m.spent(run.hero, after) > m.spent(run.hero, build)) return m.rogue.setBuild(run, after)
  }
  return run
}
