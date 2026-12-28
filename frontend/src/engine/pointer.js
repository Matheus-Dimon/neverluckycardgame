/*
 * What the pointer means over the field, in the manners of the cards (hooks/useInfo.js). The mouse: who
 * it is on stands out and is described, and a click chooses them; from then on they are there to be seen
 * and not to be read, until the mouse comes back to them. A finger: held on one it describes them, and
 * lifting it does nothing else; a tap chooses, or describes for a while whoever a tap would do nothing to;
 * any other touch takes the description away. It only tells the player's intention: whether it goes
 * through is for the match to say. No page and no three here (tests/engine.test.mjs).
 *
 * at(x, y): who is there (an id, or null); acts(id): whether choosing them does something now;
 * onHover(id), onDescribe(id): null when it is over; onPick(id).
 * time: when the finger went down and up by the events' own clock, not when the page got to them: on a
 * page that was busy for a moment, a tap is still a tap.
 */
import { HOLD_MS, TAP_MS } from '../hooks/useInfo.js'

const SLIP = 14 // CSS px a finger may move and still be holding

const find = (field, id) => field?.units.find(u => u.id === id) || field?.heroes.find(h => h.id === id) || null

/** Whether choosing them does something now: a refusal, which says why, is something too. field: see field.js. */
export function actsOn(field, id) {
  const one = find(field, id)
  if (!one) return false
  // A spell, a power or a heal waits for its target: every click is about it
  if (field.aiming && field.aiming !== 'attack') return true
  return one.aim !== null || (one.side === 'mine' && one.act === 'ready')
}

/** The mouse's own drawing over them. */
export function cursorOf(field, id) {
  const aim = find(field, id)?.aim
  return aim === 'target' ? 'crosshair' : aim === 'barred' ? 'not-allowed' : actsOn(field, id) ? 'pointer' : 'default'
}

export class Pointer {
  constructor({ at, acts, onHover, onDescribe, onPick }) {
    Object.assign(this, { at, acts, onHover, onDescribe, onPick })
    this.over = null
    this.told = null
    this.chosen = null // who the mouse chose, while it is still on them
    this.mouse = null // where the mouse is
    this.press = null // a finger that is down: { id, x, y }
    this.held = false // the click that ends a long press chooses nobody
    this.touched = false
  }

  hover(id) { if (id !== this.over) { this.over = id; this.onHover(id) } }
  describe(id) {
    clearTimeout(this.timer)
    if (id !== this.told) { this.told = id; this.onDescribe(id) }
  }

  move({ x, y, mouse }) {
    if (mouse) {
      this.mouse = { x, y }
      const id = this.at(x, y)
      this.hover(id)
      if (id !== this.chosen) { this.chosen = null; this.describe(id) }
    } else if (this.press && Math.hypot(x - this.press.x, y - this.press.y) > SLIP) {
      // It is dragging something else
      this.press = null
      this.describe(null)
    }
  }

  down({ x, y, mouse, time = 0 }) {
    this.touched = !mouse
    this.held = false
    this.since = time
    if (mouse) return
    this.describe(null)
    const id = this.at(x, y)
    this.press = { id, x, y }
    if (id !== null) this.timer = setTimeout(() => { this.held = true; this.describe(id) }, HOLD_MS)
  }

  up(time = Infinity) {
    this.press = null
    if (time - this.since < HOLD_MS) this.held = false
    if (this.touched) this.describe(null)
  }

  /** The mouse left the field, or the page took the finger for itself. */
  leave() {
    this.mouse = this.press = null
    this.hover(null)
    this.describe(null)
  }

  click({ x, y }) {
    if (this.held) { this.held = false; return }
    const id = this.at(x, y)
    if (id === null) return
    if (this.acts(id)) {
      this.chosen = id
      this.describe(null) // (it would lie over what comes next)
      this.onPick(id)
    } else if (this.touched) {
      this.describe(id)
      this.timer = setTimeout(() => this.describe(null), TAP_MS)
    }
  }

  /** Somebody moved, came or went: who is under the mouse now, and whether who is being described is still there. */
  refresh(there = () => true) {
    if (this.mouse) this.move({ ...this.mouse, mouse: true })
    else if (this.told !== null && !there(this.told)) this.describe(null)
  }

  dispose() { clearTimeout(this.timer) }
}
