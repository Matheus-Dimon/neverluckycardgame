import { cardCost, heroPowerCost, spellPower } from './helpers.js'
import { MAX_LANE_SIZE, attackObstacle, isImmune, spellTargets, unitsOf } from './rules.js'
import { AREA_DAMAGE, isSpell, spellTarget } from './cards.js'

/*
 * The brain of the rivals of the Challenge and of the Story. It tries whole turns on a copy of the game, with the game's
 * own reducer, and plays the best one it finds. It follows the same rules as the player and never
 * looks at the player's hand or deck.
 */

const AI = 'player2'
const other = (key) => (key === 'player1' ? 'player2' : 'player1')

// width: how many lines of play it compares at each move.
// foresees: whether it also considers how the player can answer with what is on the board (in
// `foreseen` of its best lines). races: whether it weighs the damage each field threatens against the life
// of the hero it threatens, so that it clears a field that is about to kill it and runs at a hero who
// cannot stop it (added on 25 December 2026, when the rivals could not stop a wide field of archers).
const SKILLS = {
  1: { width: 3, foresees: false },
  2: { width: 10, foresees: true, foreseen: 32 },
  3: { width: 32, foresees: true, foreseen: 32 },
  4: { width: 48, foresees: true, foreseen: 48, races: true },
}

const HARMFUL = ['damage', 'destroy', 'strike', 'smite', 'double_shot', 'frost', 'pierce', 'charm', 'silence', 'bounce']
const UNITS_ONLY = ['destroy', 'strike', 'smite', 'frost', 'pierce', 'empower', 'charm', 'silence', 'bounce']

/** Every move `key` can make now, as reducer actions. */
export function possibleMoves(state, key, { cards = true } = {}) {
  const player = state[key]
  const enemy = state[other(key)]
  const own = unitsOf(player)
  const moves = []

  if (cards) {
    for (const card of player.hand) {
      if (cardCost(player, card) > player.mana) continue
      if (isSpell(card)) {
        // A spell: once for each one it can be aimed at
        const targets = spellTargets(state, key, spellTarget(card), card)
        if (!targets) moves.push({ type: 'PLAY_CARD', payload: { cardId: card.id, playerKey: key } })
        else for (const target of targets) {
          moves.push({ type: 'PLAY_CARD', payload: { cardId: card.id, playerKey: key, targetCardId: target.cardId ?? null, targetIsHero: !!target.hero } })
        }
        continue
      }
      if (player.field[card.type.lane].length >= MAX_LANE_SIZE) continue
      moves.push({ type: 'PLAY_CARD', payload: { cardId: card.id, playerKey: key } })
    }
  }

  for (const power of player.heroPowers) {
    const cost = heroPowerCost(player, power)
    if (cost > player.mana || player.usedHeroPowers.includes(power.id)) continue
    const use = (targetCardId, targetIsHero, secondTargetId) => moves.push({
      type: 'APPLY_HERO_POWER_WITH_TARGET',
      payload: { playerKey: key, power: { ...power, cost }, targetCardId, targetIsHero, secondTargetId },
    })
    if (!power.requiresTarget) {
      use(null, false)
      continue
    }
    const harms = HARMFUL.includes(power.effect)
    const targets = harms ? unitsOf(enemy).filter(c => !isImmune(c, state)) : own
    if (power.effect === 'double_shot') {
      // The weakest are the ones that matter: every pair of a full board would take too long
      const weakest = [...targets].sort((a, b) => a.defense - b.defense).slice(0, 4)
      if (!weakest.length) use(null, true)
      weakest.forEach((first, i) => {
        use(first.id, true)
        for (const second of weakest.slice(i + 1)) use(first.id, false, second.id)
      })
      continue
    }
    for (const target of targets) use(target.id, false)
    if (!UNITS_ONLY.includes(power.effect)) use(null, true)
  }

  for (const unit of own) {
    if (!unit.canAttack) continue
    const targets = unit.healValue
      ? [...own, null]
      : [...unitsOf(enemy), null].filter(target => !attackObstacle(unit, target, enemy, state, true))
    for (const target of targets) {
      moves.push({
        type: 'APPLY_ATTACK_DAMAGE',
        payload: {
          attackerId: unit.id, targetId: target?.id ?? null, targetIsHero: !target,
          damage: unit.attack, playerKey: key,
        },
      })
    }
  }
  return moves
}

/**
 * Who a unit of the AI without a plan (the solo duel, the first rivals) acts on: clerics heal the
 * weakest of their own; the others take an enemy they can kill, else the weakest one, among those the
 * rules let them reach (never an immune one), and the hero when there is none.
 */
export function simpleAttack(unit, state) {
  const enemy = state[other(AI)]
  const weakest = (a, b) => a.defense - b.defense
  const targets = unit.healValue
    ? unitsOf(state[AI]).sort(weakest)
    : unitsOf(enemy).filter(target => !attackObstacle(unit, target, enemy, state, true))
      .sort((a, b) => (unit.attack >= b.defense) - (unit.attack >= a.defense) || weakest(a, b))
  return { targetId: targets[0]?.id ?? null, targetIsHero: !targets.length }
}

/**
 * Whether the AI without a plan should cast a spell now: one that hits many waits until it takes more
 * from the enemy's field than from its own, or until what it deals to the hero wins the match.
 */
export function worthCasting(state, key, card) {
  const mine = unitsOf(state[key]), theirs = unitsOf(state[other(key)])
  // The ones of 1 January 2027 that ask for a moment of their own
  const waits = card.effects.some(({ effect, value }) => {
    switch (effect) {
      case 'SPELL_REFILL': return state[key].hand.length - 1 > value - 2
      case 'SPELL_SACRIFICE': return theirs.length < 2
      case 'SPELL_SILENCE_ALL': return theirs.length < 2
      case 'SPELL_REBORN': return mine.length < 2
      case 'SPELL_RECKON': return !theirs.length || (state[key].graveyard || []).filter(c => !isSpell(c)).length < 2
      case 'SPELL_JUDGE': {
        const mighty = (units) => units.filter(c => c.attack >= value).reduce((sum, c) => sum + c.attack + c.defense, 0)
        return mighty(theirs) <= mighty(mine)
      }
      default: return false
    }
  })
  if (waits) return false
  const area = card.effects.filter(e => AREA_DAMAGE[e.effect])
  if (!area.length) return true
  const power = spellPower(state[key]), enemy = state[other(key)]
  const face = card.effects.filter(e => e.effect === 'SPELL_FACE').reduce((sum, e) => sum + e.value + power, 0)
  if (face >= enemy.hp + (enemy.armor || 0)) return true
  // What falls counts whole: it neither attacks nor heals any more
  const loss = (player, who, damage) => (who ? (who === 'all' ? unitsOf(player) : player.field[who]) : [])
    .reduce((sum, c) => sum + Math.min(damage, c.defense) + (c.defense <= damage ? c.attack || c.healValue || 0 : 0), 0)
  return area.reduce((sum, { effect, value }) => {
    const { enemy: theirs, own } = AREA_DAMAGE[effect]
    return sum + loss(enemy, theirs, value + power) - loss(state[key], own, value + power)
  }, 0) > 0
}

const WIN = 1e6
/** What each point of mana not spent in the turn takes from a line's worth. */
const IDLE_MANA = 0.6
const unitValue = (c) => (c.healValue ? c.healValue * 0.7 : c.attack * 1.2) + c.defense * 0.8 + (c.effects?.length || 0)
// The closer to zero, the more each point is worth
const heroValue = (p) => 10 * Math.sqrt(p.hp + p.armor)
const sideValue = (p) => heroValue(p) + p.hand.length * 1.5 + unitsOf(p).reduce((sum, c) => sum + unitValue(c), 0)

// The damage a field can deal next turn, worth more the closer it comes to the whole life of the hero
const RACE = 1.5, RACE_MOST = 4
function pressure(from, to) {
  const damage = unitsOf(from).reduce((sum, c) => sum + (c.healValue ? 0 : c.attack || 0), 0)
  const life = Math.max(1, to.hp + (to.armor || 0))
  return damage * RACE * Math.min(RACE_MOST, 1 + 3 * damage / life)
}

/** How good the position is for `key`. races: see SKILLS. */
function evaluate(state, key, races = false) {
  if (state.gameOver) return state.winner === key ? WIN : -WIN
  const me = state[key], them = state[other(key)]
  return sideValue(me) - sideValue(them) + (races ? pressure(me, them) - pressure(them, me) : 0)
}

/** What can still be done this turn: only matters while comparing unfinished lines. */
const potential = (p) =>
  p.mana * 0.3 + unitsOf(p).reduce((sum, c) => sum + (c.canAttack ? (c.healValue || c.attack) * 0.3 : 0), 0)

const unitKey = (c) => `${c.name}${c.attack}/${c.defense}${c.canAttack ? '!' : ''}`
const sideKey = (p) => [p.hp, p.armor, p.mana, p.usedHeroPowers, p.hand.map(c => c.name).sort(), unitsOf(p).map(unitKey).sort()].join('|')
const signature = (state) => `${sideKey(state.player1)}#${sideKey(state.player2)}`

/** The position after the best answer of who plays against `key`, with the units and powers everyone can see. */
function afterAnswer(state, reduce, key, races) {
  const player = other(key)
  let current = reduce(state, { type: 'END_TURN' })
  for (;;) {
    let best = current
    let bestValue = evaluate(current, player, races)
    for (const move of possibleMoves(current, player, { cards: false })) {
      const next = reduce(current, move)
      const value = evaluate(next, player, races)
      if (value > bestValue) [best, bestValue] = [next, value]
    }
    if (best === current || best.gameOver) return best
    current = best
  }
}

// The search is sliced so that the screen keeps moving while the rival thinks
const SLICE_MS = 10
const pause = () => new Promise(resolve => setTimeout(resolve))

/** The moves of `side` until the end of its turn (END_TURN not included). In a match it is always the AI's. */
export async function planTurn(start, reduce, skill, side = AI) {
  const { width, foresees, foreseen, races } = SKILLS[skill]
  const first = { state: { ...start, gameLog: null }, moves: [] }
  const all = [first]
  const seen = new Set([signature(first.state)])
  let lines = [first]
  let sliceEnd = performance.now() + SLICE_MS

  const breathe = async () => {
    if (performance.now() < sliceEnd) return
    await pause()
    sliceEnd = performance.now() + SLICE_MS
  }

  while (lines.length) {
    const next = []
    for (const line of lines) {
      for (const move of possibleMoves(line.state, side)) {
        const state = reduce(line.state, move)
        const moves = [...line.moves, move]
        if (state.gameOver && state.winner === side) return moves
        const key = signature(state)
        if (seen.has(key)) continue
        seen.add(key)
        const value = evaluate(state, side, races)
        next.push({ state, moves, value, rank: value + potential(state[side]) })
      }
      await breathe()
    }
    lines = next.sort((a, b) => b.rank - a.rank).slice(0, width)
    all.push(...lines)
  }

  first.value = evaluate(first.state, side, races)
  for (const line of all) line.value -= line.state[side].mana * IDLE_MANA
  all.sort((a, b) => b.value - a.value)
  if (!foresees) return all[0].moves

  let best = null
  for (const line of all.slice(0, foreseen)) {
    // Tempo: mana left on the table is gone
    const value = evaluate(afterAnswer(line.state, reduce, side, races), side, races) - line.state[side].mana * IDLE_MANA
    if (!best || value > best.value) best = { moves: line.moves, value }
    await breathe()
  }
  return best.moves
}

/** Whether a planned move still makes sense: cards drawn since the plan have other ids. */
export function isPossible(move, state) {
  const wanted = JSON.stringify(move)
  return possibleMoves(state, AI).some(m => JSON.stringify(m) === wanted)
}
