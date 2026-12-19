import React, { useEffect } from 'react'

/*
 * The 3D holograms over the units, seen from the rest of the game. This file has no three.js in
 * it: the stage (stage.js, three.js and the figures) is a chunk of its own, loaded the first time a
 * match or a preview asks for it, so the menus and the shop's tabs never pay for it.
 *
 * - One canvas and one WebGL context for the whole app, over everything, that lets the pointer through.
 * - Nothing is downloaded but that chunk: no models, no textures. The figures are built from
 *   a few shared shapes and coloured from the card's own pixel art, already in memory.
 * - It draws only while there is something to draw, at 30 frames when the figures only breathe
 *   and 60 while they act; it stops when the tab is hidden, and frees the GPU a while after the
 *   last figure is gone.
 * - If the device cannot keep up, it lowers its resolution, then stops the idle motion, then turns
 *   itself off for the session. The player can turn it off (or back on) in the sound panel.
 */

const KEY = 'neverlucky.holograms' // 'on' | 'off'; nothing: decided by the device
let mode = null
let turnedOffForSession = false
const listeners = new Set()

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

/** A device that holds the holograms without slowing the match down, when the player did not choose. */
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
    if (chosen === 'off' || turnedOffForSession || typeof document === 'undefined') return false
    return hasWebGL() && (chosen === 'on' || capable())
  },
  set(on) {
    mode = on ? 'on' : 'off'
    turnedOffForSession = false
    try { localStorage.setItem(KEY, mode) } catch { /* private mode: lasts until the page closes */ }
    listeners.forEach(fn => fn())
  },
  /** The stage could not keep up: off until the page is opened again (the choice is not saved). */
  giveUp() {
    turnedOffForSession = true
    listeners.forEach(fn => fn())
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

function loadStage() {
  if (stage) return Promise.resolve(stage)
  loading ||= import('./stage.js').then(({ HologramStage }) => {
    stage = new HologramStage({ onGiveUp: () => hologramSettings.giveUp() })
    return stage
  }).catch(error => {
    console.error('Holograms not loaded:', error)
    hologramSettings.giveUp()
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
   * A unit acts. kind: 'melee' | 'arrow' | 'spell' | 'heal'; from, to: the centres on screen;
   * duration: when the blow lands (ms). Returns whether the hologram shows it.
   */
  act: (move) => (holograms.active() ? stage.act(move) : false),
  /** What each side wears: { mine: { skin, frame }, theirs: { skin, frame } }. */
  setLooks: (looks) => { pendingLooks = looks; stage?.setLooks(looks) },
}
let pendingLooks = null
export const looksForStage = () => pendingLooks

/**
 * A hologram outside the board, for the previews: the unit `cardId` as `skin` and `frame` would
 * show it. The figure stands on this element's lower edge.
 */
export function HoloSpot({ cardId, skin = null, frame = null, side = 'mine', z = null, className = '' }) {
  const on = useHolograms(true)
  if (!on) return null
  return React.createElement('span', {
    className: `holo-spot ${className}`,
    'data-holo-card': cardId,
    'data-holo-skin': skin || undefined,
    'data-holo-frame': frame || undefined,
    'data-holo-side': side,
    'data-holo-z': z || undefined,
    'aria-hidden': 'true',
  })
}
