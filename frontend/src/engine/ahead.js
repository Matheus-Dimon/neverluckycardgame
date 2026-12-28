/*
 * An engine made ahead of the match, on the screens that come right before it (the dice, the choice of
 * who plays first): its shaders are compiled, its hall is laid and one of each thing has been drawn by the
 * time the board opens, which takes it as it is (Battlefield.jsx) instead of making one of its own. There is
 * never more than one: the board leaves with it, and the screens that do not lead to a match let go of it.
 */
import { fieldOf } from './field.js'
import { Engine } from './index.js'

const REHEARSAL = { // nobody's match: one of each kind of figure, for what they are drawn with
  turn: 1, turnCount: 1,
  player1: { hp: 1, hand: [], field: { melee: [{ id: 'p1_001_ahead', attack: 1, defense: 1, effects: [], canAttack: true }], ranged: [] } },
  player2: { hp: 1, hand: [], field: { melee: [], ranged: [{ id: 'p2_002_ahead', attack: 1, defense: 1, effects: [], canAttack: false }] } },
}

let kept = null

/** About what the board will leave to the field: the real room is measured as it opens. */
function roughView() {
  const width = window.innerWidth, height = Math.round(window.innerHeight * 0.72)
  return { width, height, area: { x: width * 0.16, y: 12, width: width * 0.68, height: height - 24 }, page: { left: 0, top: 0 } }
}

/** Makes it, unless there is one. calm: reduced motion. */
export function makeAhead(calm) {
  if (kept && !kept.gone) return
  try {
    const canvas = document.createElement('canvas')
    const engine = new Engine({ canvas, view: roughView(), calm, onFail: () => { if (kept === engine) kept = null } })
    kept = engine
    engine.rehearse(fieldOf(REHEARSAL))
  } catch (error) { // the match makes its own, and says what is wrong if that fails too
    console.warn('Battlefield engine, ahead of the match:', error?.message || error)
    kept = null
  }
}

/** The one that is ready, or getting there; from now on it is of whoever asks. Null when there is none. */
export function takeAhead() {
  const engine = kept && !kept.gone && !kept.lost ? kept : null
  if (kept && !engine) kept.dispose()
  kept = null
  return engine
}

/** No match comes after all. */
export function dropAhead() { takeAhead()?.dispose() }
