import React, { useEffect } from 'react'
import { afterFx } from '../utils/gpuTurn.js'

/*
 * The 3D holograms over the units, seen from the rest of the game. This file has no three.js in
 * it: the stage (stage.js and three.js) and the figures (model/) are chunks of their own, loaded the
 * first time a match or a preview asks for them, so the menus and the shop's tabs never pay for them.
 *
 * - One canvas and one WebGL context for the whole app, over everything, that lets the pointer through.
 * - Nothing is downloaded but those chunks: no model files, no textures. The figures are built in
 *   code from their roster; a card without one yet is its own pixel art in relief.
 * - It draws only while there is something to draw, at 30 frames when the figures only breathe
 *   and 60 while they act; it stops when the tab is hidden, and frees the GPU a while after the
 *   last figure is gone.
 * - If the device cannot keep up, it lowers its resolution and relief, then stops the idle motion
 *   (watchdog.js), and comes back up when the frames are good again or another match starts. It
 *   never hides the figures for that: only without WebGL, or when the browser keeps taking its
 *   context away, does it turn itself off, and then it says so (HoloNotice) with a way back on.
 *   The player can turn it off (or back on) in the sound panel; that choice always wins.
 */

const KEY = 'neverlucky.holograms' // 'on' | 'off'; nothing: decided by the device
let mode = null
let autoOff = null // why the game turned them off this session (no WebGL, a context lost again and again)
const listeners = new Set()
const notify = () => listeners.forEach(fn => fn())

function readMode() {
  if (mode !== null) return mode
  try { mode = localStorage.getItem(KEY) || 'auto' } catch { mode = 'auto' }
  return mode
}

let webgl = null
/** Whether the browser draws WebGL at all (asked once; the test context is freed at once). */
function hasWebGL() {
  if (webgl !== null) return webgl
  try {
    const canvas = document.createElement('canvas')
    const gl = canvas.getContext('webgl2') || canvas.getContext('webgl')
    webgl = !!gl
    gl?.getExtension('WEBGL_lose_context')?.loseContext()
  } catch {
    webgl = false
  }
  return webgl
}

/**
 * A device that holds the full holograms. One that does not still gets them, still (no idle motion,
 * no particles, the coarser relief): where there is a unit there is a hologram.
 */
function capable() {
  const memory = navigator.deviceMemory ?? 8
  const cores = navigator.hardwareConcurrency ?? 8
  const saveData = navigator.connection?.saveData
  return memory >= 4 && cores >= 4 && !saveData
}

export const hologramSettings = {
  get mode() { return readMode() },
  /** Whether the holograms are drawn now. */
  get on() {
    const chosen = readMode()
    if (chosen === 'off' || autoOff || typeof document === 'undefined') return false
    return hasWebGL()
  },
  /** Why they are off when the player did not turn them off: null, or a reason in English (for reports). */
  get autoOff() {
    if (readMode() === 'off' || typeof document === 'undefined') return null
    return autoOff || (hasWebGL() ? null : 'WebGL not available')
  },
  set(on) {
    mode = on ? 'on' : 'off'
    autoOff = null
    if (on && stage?.off) stage = null // a fresh stage, a fresh context
    try { localStorage.setItem(KEY, mode) } catch { /* private mode: lasts until the page closes */ }
    notify()
  },
  /** The stage cannot draw (no WebGL, contexts lost again and again): off, and the player is told. */
  giveUp(reason) {
    autoOff = reason || 'unknown'
    notify()
  },
  subscribe(fn) {
    listeners.add(fn)
    return () => listeners.delete(fn)
  },
}

/* ── The stage, loaded on demand and shared ─────────────────── */
let stage = null
let loading = null
let users = 0
let lastIssue = null

function loadStage() {
  if (stage) return Promise.resolve(stage)
  // After the effects canvas has started (see utils/gpuTurn.js), loading in the meantime
  // The models come alongside (stage.js takes them from the same import)
  loading ||= Promise.all([import('./stage.js'), afterFx(), import('./model/build.js').catch(() => null)]).then(([{ HologramStage }]) => {
    stage = new HologramStage({ onGiveUp: (reason) => hologramSettings.giveUp(reason), onStatus: notify, start: capable() ? 0 : 2 })
    loading = null
    return stage
  }).catch(error => {
    // Usually the network: the next match (or the next preview) asks again
    console.error('Holograms not loaded:', error)
    lastIssue = `stage not loaded: ${error?.message || error}`
    loading = null
    return null
  })
  return loading
}

/** Asks for the stage while `want` holds; the last one to leave lets it sleep. */
export function useHolograms(want = true) {
  const [on, setOn] = React.useState(() => hologramSettings.on)
  useEffect(() => hologramSettings.subscribe(() => setOn(hologramSettings.on)), [])
  const active = want && on
  useEffect(() => {
    if (!active) return
    let cancelled = false
    users++
    loadStage().then(s => { if (s && !cancelled) s.wake() })
    return () => {
      cancelled = true
      users--
      if (users <= 0) stage?.sleep()
    }
  }, [active])
  return active
}

/** What the rest of the game tells the stage; nothing happens while it is not drawing. */
export const holograms = {
  /** Whether a unit's attack is shown by its hologram (the board then makes it last longer). */
  active: () => !!stage?.awake && hologramSettings.on,
  /** Whether the unit `id` has a hologram on screen now (then its attack is the hologram's). */
  has: (id) => holograms.active() && id != null && stage.has(id),
  /**
   * A unit acts. kind: 'melee' | 'ranged' | 'heal'; to: the centre of its target on screen; duration:
   * when the blow lands (ms); damage: how hard. shoot({ from, to, flight, over }): draws what it lets go,
   * in the page's pixels, and says whether it did (if not, the hologram draws it). Returns false when no
   * hologram shows it, else what goes with the gesture (HologramStage.cueOf).
   */
  act: (move) => (holograms.active() ? stage.act(move) : false),
  /** The same, of a hero who has just cast ('hero:<player1|player2>'), or null. */
  cueOf: (id) => (holograms.active() ? stage.cueOf(id) : null),
  /** Where the body of who stands on 'card:<id>' or 'hero:<player1|player2>' is, on screen; null without a figure there. */
  bodyOf: (key) => (key && holograms.active() ? stage.bodyOf(key) : null),
  /** The board changed what a unit may do (data-spent, BattlefieldLane): whoever must kneel or rise does it now. */
  stir: () => { if (holograms.active()) stage.stir() },
  /** Whether that side's hero ('player1' | 'player2') stands on their altar now. */
  hasHero: (key) => holograms.has(`hero:${key}`),
  /** A hero casts (HologramStage.cast). Returns when the spell leaves their hand, in ms, or null. */
  cast: (spell) => (holograms.active() ? stage.cast(spell) : null),
  /** A hero does an emote (dances.js). Returns whether their hologram is there to do it. */
  dance: (key, emote) => (holograms.active() ? stage.dance(key, emote) : false),
  /** A hero has fallen (the finishing blow). */
  fall: (key) => { if (holograms.active()) stage.fall(key) },
  /** A hero is wounded or healed now. */
  hurt: (key, heal) => { if (holograms.active()) stage.hurt(key, heal) },
  /** What happened to them, for whoever reports a problem: also `nlHolograms()` in the console. */
  diagnostics: () => ({ mode: readMode(), on: hologramSettings.on, autoOff: hologramSettings.autoOff, lastIssue, stage: stage?.diagnostics() ?? null }),
  /** Cards that may come to the field soon: their reliefs are made ahead, when the browser is idle. */
  prefetch: (cardIds) => { if (holograms.active()) stage.prefetch(cardIds) },
  /** What each side wears: { mine: { skin, frame }, theirs: { skin, frame } }. */
  setLooks: (looks) => { pendingLooks = looks; stage?.setLooks(looks) },
  /** The same, as it was last told (what the engine of the battlefield reads). */
  looks: () => pendingLooks,
}
let pendingLooks = null
export const looksForStage = () => pendingLooks

/**
 * A hologram outside the board, for the previews: the unit `cardId` as `skin` and `frame` would
 * show it, or the hero of `portrait`, whole, from head to foot. The figure stands on this element's
 * lower edge, standing. name: what a hero answers to in `holograms.cast` and `hasHero`. yaw: turns
 * the figure to that angle (radians) instead of its own three quarters; it never turns by itself.
 */
export function HoloSpot({ cardId, portrait = null, name = null, skin = null, frame = null, side = 'mine', z = null, yaw = null, className = '' }) {
  const on = useHolograms(true)
  if (!on) return null
  return React.createElement('span', {
    className: `holo-spot ${className}`,
    'data-holo-card': cardId,
    'data-holo-portrait': portrait || undefined,
    'data-holo-name': name || undefined,
    'data-holo-skin': skin || undefined,
    'data-holo-frame': frame || undefined,
    'data-holo-side': side,
    'data-holo-z': z || undefined,
    'data-holo-yaw': yaw ?? undefined,
    'aria-hidden': 'true',
  })
}

if (typeof window !== 'undefined') window.nlHolograms = () => holograms.diagnostics()
