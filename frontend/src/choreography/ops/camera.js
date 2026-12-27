import { combatFX } from '../../components/CombatFX.jsx'
import { reducedMotion } from '../../utils/heroMotion.js'
import { combatSettings } from '../settings.js'

/*
 * The camera of a score: the scene darkens round where the spell lands, the name of a great spell,
 * a flash of the whole screen and a push of the board. With less motion asked for, only the
 * darkening shows (still, see combat.css); a flash never comes more than 3 times a second.
 */
const FLASHES_PER_SECOND = 3
let flashes = []

/** A layer over the board, removed when its animation ends (or after its time, whatever happens). */
function overlay(className, ms, style = {}, text = '') {
  if (typeof document === 'undefined') return
  const el = document.createElement('div')
  el.className = className
  el.setAttribute('aria-hidden', 'true')
  for (const [name, value] of Object.entries(style)) el.style.setProperty(name, value)
  if (text) el.textContent = text
  document.body.appendChild(el)
  setTimeout(() => el.remove(), ms + 100)
}

const real = (ms, run) => ms / (run?.speed || 1)

/** The scene darkens, lighter where the spell lands. */
function dim({ params: p = {}, dur }, scene, run) {
  const to = scene.to || scene.from
  const ms = real(dur, run)
  overlay('combat-dim', ms, {
    '--dim-ms': `${ms}ms`,
    '--dim-depth': String(p.depth ?? 0.6),
    '--dim-x': to ? `${(to.x / window.innerWidth) * 100}%` : '50%',
    '--dim-y': to ? `${(to.y / window.innerHeight) * 100}%` : '50%',
  })
}

/** The name of a great spell, in carved letters, the first time it is cast in the match. */
function title({ dur }, scene, run) {
  if (!scene.title) return
  const ms = real(dur, run)
  overlay('spell-title', ms, { '--title-ms': `${ms}ms` }, scene.title)
}

/** The whole screen flashes in the colour of the school. */
function flash({ params: p = {}, dur }, scene, run) {
  if (reducedMotion()) return
  const now = performance.now()
  flashes = flashes.filter(t => now - t < 1000)
  if (flashes.length >= FLASHES_PER_SECOND) return
  flashes.push(now)
  const color = scene.flashColor ?? { fire: 0xf2902e, ice: 0xc8e6f4, lightning: 0xd6ecff, holy: 0xfdedb0, shadow: 0x2e1642, nature: 0x96bc48, arcane: 0xc4b4f0 }[scene.school] ?? 0xffffff
  combatFX.screenFlash(color, p.alpha ?? 0.25, real(dur, run) / 1000)
}

/** The board is pushed along the blow. */
function shake({ params: p = {} }, scene) {
  if (!combatSettings.shake) return
  combatFX.shake(p.intensity ?? 6, p.angle ?? scene.angle)
}

export const CAMERA_OPS = { 'camera.dim': dim, 'camera.title': title, 'camera.flash': flash, 'camera.shake': shake }
