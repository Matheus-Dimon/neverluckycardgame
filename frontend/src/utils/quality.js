/*
 * How much the effects may cost now: one level for all of them, the holograms' (holograms/watchdog.js):
 * 0 full · 1 lighter · 2 still. The holograms' stage sets it when it starts, from what the device can
 * do, and again each time its watchdog moves it with the frames it measures (holograms/stage.js). The
 * light of the powers (components/SpellFX.js) follows it. Until the holograms start, or with them
 * turned off, it is 0.
 */
let level = 0

export const quality = {
  get level() { return level },
  set level(next) { level = Math.max(0, Math.min(2, Math.round(next) || 0)) },
}
