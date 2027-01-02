/*
 * From the state of a match to what the engine draws: who stands where, with which numbers, what each
 * one may still do, what guards or holds it, what it is to the target being chosen, and what its owner
 * wears. Only reading: the rules stay in utils/rules.js, the reading of the auras in utils/combatState.js
 * (the same that the cards of the board use) and that of the targets in utils/aim.js.
 */
import { cardById, heroCard, standIn } from '../holograms/figures.js'
import { aimOf } from '../utils/aim.js'
import { combatState, readLane } from '../utils/combatState.js'
import { STARTING_HP, healPower } from '../utils/constants.js'
import { isFrozen, isImmune, isShielded } from '../utils/rules.js'

const SIDES = { mine: 'player1', theirs: 'player2' }
const LANES = ['melee', 'ranged']

/** What the numbers of a unit say, as its card does: healing in the place of the attack for those who heal, with what their hero adds to it (bonus). */
export function numbersOf(card, bonus = 0) {
  const cures = card.healValue || card.currentHeal || 0, heal = cures > 0 ? cures + bonus : 0
  return {
    left: heal > 0 ? { kind: 'heal', value: heal } : { kind: 'attack', value: card.attack || card.currentAttack || 0 },
    life: card.defense || 0,
  }
}

/*
 * The signs that matter first to the match, since not all of them fit: who draws the blows to itself, then
 * what guards or holds a unit (which its own shape in the scene tells as well); then the others, as on the card.
 */
const FIRST = ['TAUNT', 'FROZEN', 'SHIELDED', 'IMMUNE_FIRST_TURN']

/** What it does, one sign each. The immunity of the first round leaves when it is over: it guards nobody now. */
export function signsOf(card, immune) {
  const own = [...new Set((card.effects || []).map(e => e?.effect).filter(Boolean))].filter(e => e !== 'IMMUNE_FIRST_TURN' || immune)
  return [...FIRST.filter(e => own.includes(e)), ...own.filter(e => !FIRST.includes(e))]
}

/**
 * The same field with those who have just left it still in their places, while they are seen to die.
 * fallen: their ids → { unit }; before: the field as it was seen, which says between whom each one stood.
 */
export function withFallen(field, fallen, before) {
  if (!fallen.size) return field
  const units = [], here = new Set([...field.units, ...field.heroes].map(u => u.id))
  const rows = new Set([...field.units, ...before.units].map(u => u.row))
  for (const row of rows) {
    const list = field.units.filter(u => u.row === row), stood = before.units.filter(u => u.row === row)
    stood.forEach((one, i) => {
      if (here.has(one.id) || !fallen.has(one.id)) return
      const left = stood.slice(0, i).findLast(other => list.some(u => u.id === other.id))
      list.splice(left ? list.findIndex(u => u.id === left.id) + 1 : 0, 0, fallen.get(one.id).unit)
    })
    units.push(...list.map((u, index) => ({ ...u, index, count: list.length })))
  }
  const heroes = before.heroes.filter(h => !here.has(h.id) && fallen.has(h.id)).map(h => fallen.get(h.id).unit)
  return { ...field, units, heroes: [...field.heroes, ...heroes] }
}

/**
 * The life a hero began the match with, which what they have left is measured against: the first that was seen
 * of them, and never less than anybody has. Who comes into a dungeon's next floor hurt had more when whole.
 */
const fullOf = (state, player, before) => (before && before.game === state.gameId && before.heroes.find(h => h.id === `hero:${player}`)?.full)
  || Math.max(state[player].hp, state.tutorialMode ? 0 : STARTING_HP, (player === 'player1' && state.challenge?.fullHp) || 0)

/**
 * state: the match's; looks: { mine: { skin, frame, board, weapon }, theirs: ... }; portraits: the hero of each
 * side; before: what this returned the last time (it tells who had struck, see readLane, and how whole a hero was).
 */
export function fieldOf(state, { looks, portraits, before = null } = {}) {
  const turn = state.turn === 1 || state.turn === 'player1' ? 'mine' : 'theirs'
  const aim = aimOf(state)
  const units = [], heroes = [], lanes = {}, boards = {}
  for (const [side, player] of Object.entries(SIDES)) {
    const { skin = null, frame = null, board = null, weapon = null } = looks?.[side] || {}
    const who = state[player]
    boards[side] = board
    for (const lane of LANES) {
      const cards = who.field[lane]
      const read = readLane(cards, before?.lanes?.[`${side}.${lane}`], { turnCount: state.turnCount, mine: side === 'mine' })
      lanes[`${side}.${lane}`] = read
      cards.forEach((card, index) => {
        const unit = read.get(card.id), immune = isImmune(card, state)
        units.push({
          id: card.id, side, lane, row: `${side}.${lane}`, index, count: cards.length, skin, frame,
          card: cardById(card.id) || standIn(card.id, side),
          ...numbersOf(card, healPower(who)),
          signs: signsOf(card, immune),
          act: combatState(unit, turn === side), // 'ready' | 'summoned' | 'attacked' | null
          kneels: unit.kneels,
          immune, shielded: isShielded(card), frozen: isFrozen(card),
          selected: aim?.from === card.id,
          aim: aim?.of({ cardId: card.id }) ?? null, // 'target' | 'barred' | null
          picked: aim?.picked?.cardId === card.id,
        })
      })
    }
    // At zero life the hero is not on the field
    if (who.hp > 0) {
      const full = fullOf(state, player, before)
      heroes.push({
        id: `hero:${player}`, side, hero: true, skin, frame, weapon, card: heroCard(portraits?.[side] || (side === 'mine' ? 'guerreiro' : 'necromante')),
        full, life: who.hp, health: Math.min(1, who.hp / full), // how much of them is left shows in how they stand and breathe (breath.js)
        // The hero is who acts when a power or a spell is being aimed
        selected: side === 'mine' && (aim?.kind === 'power' || aim?.kind === 'spell'),
        aim: aim?.of({ hero: player }) ?? null,
        picked: aim?.picked?.hero === player,
      })
    }
  }
  return { game: state.gameId, turn, units, heroes, lanes, boards, aiming: aim?.kind ?? null }
}
