/*
 * How much the effects may cost now: one level for all of them, the holograms' (holograms/watchdog.js):
 * 0 full · 1 lighter · 2 still. The holograms' stage sets it when it starts, from what the device can
 * do, and again each time its watchdog moves it with the frames it measures (holograms/stage.js). The
 * light of the powers (components/SpellFX.js) follows it. Until the holograms start, or with them
 * turned off, it is the level the device was judged at (choreography/device.js), or 0.
 *
 * forced: a level nobody moves (the studio's buttons, ?perf&q=2 of scripts/perf/measure.mjs).
 */
import { STUDIO } from '../studio/flag.js'

let level = 0
let floor = 0 // the lightest the fights' own measure allows (choreography/device.js): the level never goes under it
let forced = null
const clamp = (next) => Math.max(0, Math.min(2, Math.round(next) || 0))

if (typeof window !== 'undefined' && window.location) {
  const asked = new URLSearchParams(window.location.search).get('q')
  const measured = new URLSearchParams(window.location.search).has('perf') || STUDIO
  if (measured && asked !== null && /^[012]$/.test(asked)) forced = Number(asked)
}

export const quality = {
  get level() { return forced ?? Math.max(level, floor) },
  set level(next) { level = clamp(next) },
  get floor() { return floor },
  set floor(next) { floor = clamp(next) },
  get forced() { return forced },
  set forced(next) { forced = next === null || next === undefined ? null : clamp(next) },
}
