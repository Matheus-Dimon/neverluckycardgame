/*
 * The trail of a giant weapon (holograms/weapons.js) while its hero strikes with it: the sheet of light its
 * blade leaves as it comes down, and what bursts out where it lands. It follows the figure as it is drawn,
 * and goes by the times of the blow (poses.js, blowOf): it adds nothing to them.
 */
import { combatSettings } from '../choreography/settings.js'
import { combatFX } from '../vfx/combat.js'
import { load, vfx } from '../vfx/target.js'
import { scaleOf } from '../vfx/kit.js'
import { lands, shed } from '../vfx/weapons.js'

const BEFORE = 170, AFTER = 190 // ms of the swing, round the instant it touches
const LAST = 0.26 // seconds each stretch of the sheet takes to go
const SLOW = 1.6, FAST = 6 // units of the hall a second: a tip slower than that leaves nothing, a faster one all of it
const FINE = 4 // how many stretches between two frames: what is a chord at 30 frames a second is seen as a curve
const mix = (a, b, k) => ({ x: a.x + (b.x - a.x) * k, y: a.y + (b.y - a.y) * k, z: a.z + (b.z - a.z) * k })
/** Through p1 (k: 0) and p2 (1), as p0 and p3 bend it. */
const curve = (p0, p1, p2, p3, k) => {
  const at = (a, b, c, d) => b + 0.5 * k * (c - a + k * (2 * a - 5 * b + 4 * c - d + k * (3 * (b - c) + d - a)))
  return { x: at(p0.x, p1.x, p2.x, p3.x), y: at(p0.y, p1.y, p2.y, p3.y), z: at(p0.z, p1.z, p2.z, p3.z) }
}
/** How much light it leaves at that speed, from 0 to 1. */
export const litAt = (speed) => { const k = Math.max(0, Math.min(1, (speed - SLOW) / (FAST - SLOW))); return k * k * (3 - 2 * k) }

/** The rows of the sheet, oldest first: { inner, outer, age (0 to 1), lit }. samples: { inner, outer, t, lit }, one for each frame. */
export function sheetOf(samples, now) {
  const rows = []
  const add = (inner, outer, t, lit) => rows.push({ inner, outer, age: Math.min(1, (now - t) / LAST), lit })
  samples.forEach((b, i) => {
    const c = samples[i + 1]
    if (!c) { add(b.inner, b.outer, b.t, b.lit); return }
    const a = samples[i - 1] || b, d = samples[i + 2] || c
    for (let n = 0; n < FINE; n++) {
      const k = n / FINE
      add(curve(a.inner, b.inner, c.inner, d.inner, k), curve(a.outer, b.outer, c.outer, d.outer, k), b.t + (c.t - b.t) * k, b.lit + (c.lit - b.lit) * k)
    }
  })
  return rows
}

/** `mini` begins act, a blow on `target` with the giant weapon it wears. */
export function swings(engine, mini, act, target) {
  const { fx } = engine, { weapon } = mini, samples = []
  let struck = false, dropped = 0
  const seen = (point) => fx.lens.see(point)
  fx.ribbon((strips) => {
    const now = performance.now(), t = now / 1000, e = now - act.start
    if (e < act.D - BEFORE) return mini.actor?.act === act
    if (!struck && e >= act.D) {
      struck = true
      const at = engine.bodies.find(body => body.id === target.key)
      if (at) {
        vfx.about(at.x, at.y, () => lands(weapon, at.x, at.y, at.h))
        if (weapon.heavy && combatSettings.shake) combatFX.shake(13, Math.PI / 2)
      }
    }
    if (e < act.D + AFTER && mini.actor?.act === act) {
      const { from, to } = mini.blade, before = samples[samples.length - 1]
      const far = before ? Math.hypot(to.x - before.outer.x, to.y - before.outer.y, to.z - before.outer.z) / Math.max(0.001, t - before.t) : 0
      const lit = litAt(far)
      samples.push({ inner: mix(from, to, 0.3), outer: mix(from, to, 1.02), t, lit })
      if (lit > 0.3) { const tip = seen(mix(from, to, 0.6 + 0.4 * Math.random())); shed(weapon, tip.x, tip.y, scaleOf(150), Math.max(1, Math.round(3 * load()))) }
    } else dropped ||= t
    while (samples.length > 1 && t - samples[1].t > LAST) samples.shift()
    strips.sheet(sheetOf(samples, t), weapon.ramp)
    return !dropped || t - dropped < LAST
  }, Math.max(0, act.D - BEFORE) / 1000)
}
