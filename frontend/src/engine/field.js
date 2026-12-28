/*
 * From the state of a match to what the engine draws: who stands where, with which numbers, what each
 * one may still do, and what its owner wears. Only reading: the rules stay in utils/rules.js and the
 * reading of the auras in utils/combatState.js, the same that the cards of the board use.
 */
import { cardById, heroCard, standIn } from '../holograms/figures.js'
import { combatState, readLane } from '../utils/combatState.js'

const SIDES = { mine: 'player1', theirs: 'player2' }
const LANES = ['melee', 'ranged']

/** What the numbers of a unit say, as its card does: healing in the place of the attack for those who heal. */
export function numbersOf(card) {
  const heal = card.healValue || card.currentHeal || 0
  return {
    left: heal > 0 ? { kind: 'heal', value: heal } : { kind: 'attack', value: card.attack || card.currentAttack || 0 },
    life: card.defense || 0,
  }
}

/**
 * state: the match's; looks: { mine: { skin, frame }, theirs: ... }; portraits: the hero of each side;
 * before: what this returned the last time (it tells who had struck, see readLane).
 */
export function fieldOf(state, { looks, portraits, before = null } = {}) {
  const turn = state.turn === 1 || state.turn === 'player1' ? 'mine' : 'theirs'
  const units = [], heroes = [], lanes = {}
  for (const [side, player] of Object.entries(SIDES)) {
    const { skin = null, frame = null } = looks?.[side] || {}
    const who = state[player]
    for (const lane of LANES) {
      const cards = who.field[lane]
      const read = readLane(cards, before?.lanes?.[`${side}.${lane}`], { turnCount: state.turnCount, mine: side === 'mine' })
      lanes[`${side}.${lane}`] = read
      cards.forEach((card, index) => {
        const unit = read.get(card.id)
        units.push({
          id: card.id, side, lane, row: `${side}.${lane}`, index, count: cards.length, skin, frame,
          card: cardById(card.id) || standIn(card.id, side),
          ...numbersOf(card),
          signs: (card.effects || []).map(e => e?.effect).filter(Boolean),
          act: combatState(unit, turn === side), // 'ready' | 'summoned' | 'attacked' | null
          kneels: unit.kneels,
        })
      })
    }
    // At zero life the hero is not on their altar
    if (who.hp > 0) heroes.push({ id: `hero:${player}`, side, hero: true, skin, frame, card: heroCard(portraits?.[side] || (side === 'mine' ? 'guerreiro' : 'necromante')) })
  }
  return { turn, units, heroes, lanes }
}
