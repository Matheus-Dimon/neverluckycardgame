import { isFrozen } from './rules.js'

/*
 * What each unit of a lane may still do, for everything that shows it: the aura on its card (cards.css)
 * and whether its figure stands or kneels (holograms/stage.js). One rule for every kind of match.
 *
 * A unit is spent once it has struck and cannot strike again now, and stays so, ice or not, until it
 * can. Not being able to strike is not enough: one that has just come (summoned, stolen, reborn) or
 * that the ice keeps from its turn has not struck.
 *
 * The server does not send `hasAttacked`, and the ice melts as the turn begins and leaves no trace: so
 * each unit is compared with what the lane showed of it before.
 */
const hasCharge = (card) => !!card.effects?.some(e => e?.effect === 'CHARGE')
/** It came into the field since its owner's last turn began (summoned, stolen, reborn). */
const cameNow = (card, turnCount) => card.turnPlayed >= (card.currentTurn ?? turnCount)

/** One the lane has not shown yet. live: it comes into a lane that was already on screen. */
function foundSpent(card, turnCount, live) {
  const came = cameNow(card, turnCount)
  if (live && came) return false // whatever `hasAttacked` says of its old body
  if (typeof card.hasAttacked === 'boolean') return card.hasAttacked
  // An online match loaded halfway: one that could have struck is taken to have done so, which is
  // wrong only of a unit that is sitting out the ice in this very round
  return !isFrozen(card) && (!came || hasCharge(card))
}

/** One the lane showed before, that cannot strike now. mine: it is this player's. */
function stillSpent(card, was, mine) {
  if (typeof card.hasAttacked === 'boolean') return was.can ? card.hasAttacked : was.spent
  if (isFrozen(card)) return was.spent
  if (card.currentTurn === was.turn) return was.can || was.spent
  // Its owner's turn began in a state that was never shown (useOnlineMatch goes on to the newest): a
  // unit of this player's is sitting it out, frozen as the other's turn ended; the rival's has struck
  return mine || was.iced ? was.spent : true
}

/**
 * The units of a lane: Map id → { can, spent, kneels, … }. before: what this returned for the lane last
 * time, null the first. kneels: its figure is down, once it has struck (spent) and also from the moment
 * it comes into the field until it may strike (the yellow aura, 'summoned'), but not for the ice alone. Asking again for the same cards changes nothing (React may render twice).
 */
export function readLane(cards, before, { turnCount, mine }) {
  const units = new Map()
  for (const card of cards) {
    const was = before?.get(card.id), can = !!card.canAttack
    const spent = !can && (was ? stillSpent(card, was, mine) : foundSpent(card, turnCount, !!before))
    const kneels = spent || (!can && cameNow(card, turnCount))
    units.set(card.id, { can, spent, kneels, iced: isFrozen(card), turn: card.currentTurn })
  }
  return units
}

/**
 * The aura of a unit in its owner's turn: 'ready' may strike · 'attacked' has struck · 'summoned'
 * waits for the next round (it has just come, or the ice took this one). None in the other's turn.
 */
export const combatState = ({ can, spent }, isOwnerTurn) => (!isOwnerTurn ? null : can ? 'ready' : spent ? 'attacked' : 'summoned')
