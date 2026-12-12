/**
 * AnimationDirector — decoupled event queue for hologram VFX.
 * Game state changes do NOT block animations; animations do NOT block state.
 *
 * Usage:
 *   director.enqueue({ type: 'ATTACK', attackerCard, targetCard, lane, faction })
 *   director.subscribe(handler)   → returns unsubscribe fn
 */

class AnimationDirector {
  constructor() {
    this._queue  = []
    this._active = false
    this._subs   = []
  }

  enqueue(event) {
    this._queue.push(event)
    if (!this._active) this._flush()
  }

  subscribe(fn) {
    this._subs.push(fn)
    return () => { this._subs = this._subs.filter(s => s !== fn) }
  }

  _notify(event) {
    this._subs.forEach(fn => fn(event))
  }

  _flush() {
    if (this._queue.length === 0) { this._active = false; return }
    this._active = true
    const event  = this._queue.shift()
    const dur    = event.duration ?? DURATIONS[event.type] ?? 800
    this._notify({ ...event, phase: 'START' })
    setTimeout(() => {
      this._notify({ ...event, phase: 'END' })
      this._flush()
    }, dur)
  }
}

// Default durations (ms) per animation type
const DURATIONS = {
  ATTACK:          900,
  HEAL:            700,
  BATTLECRY:       600,
  HERO_POWER:      750,
  DEATHRATTLE:     800,
  PASSIVE_TRIGGER: 500,
  PLAY_CARD:       400,
  DRAW:            350,
}

// Singleton exported for use across the app
export const director = new AnimationDirector()

/** Convenience: build an ATTACK event from two card objects */
export function buildAttackEvent(attackerCard, targetCard, attackerFaction) {
  return {
    type:            'ATTACK',
    attackerCard,
    targetCard,
    attackerFaction,
    unitType:        attackerCard?.type?.name,
  }
}

/** Convenience: build a HERO_POWER event */
export function buildHeroPowerEvent(power, playerKey, targetCard = null) {
  return {
    type:       'HERO_POWER',
    power,
    playerKey,
    targetCard,
    faction:    playerKey === 'player1' ? 'luz' : 'trevas',
  }
}
