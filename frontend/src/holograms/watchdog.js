/*
 * How much the holograms may cost, decided from how the frames go. No three.js here, so that it
 * can be tested on its own (tests/holoWatchdog.test.mjs).
 *
 * Levels: 0 full · 1 lighter (coarser relief, half the particles, idle at 20 fps) · 2 still (no
 * idle motion, no particles). There is no level that hides the figures: the floor is 2, and only
 * the absence of WebGL or a context the browser keeps taking away turns them off (see Losses).
 *
 * A window is WINDOW ms of frames. Two slow windows in a row raise the level; RECOVER good windows
 * in a row lower it again, never below where the device started.
 */
export const WINDOW = 1500
export const SLOW_WINDOWS = 2
export const RECOVER = 8 // 12 s of good frames
export const FLOOR = 2
export const CPU_SLOW = 7 // ms of our own work per frame
export const GAP_SLOW = 34 // ms between animation frames while something moves (under 30 fps)
export const GAP_IDLE_SLOW = 60 // ms between animation frames while nothing moves (the page itself is struggling)

export class Watchdog {
  /** start: the level the device begins at, and never goes under; cpuSlow: the ms of work per frame that are too many. */
  constructor(start = 0, { cpuSlow = CPU_SLOW } = {}) {
    this.start = Math.min(FLOOR, start)
    this.cpuSlow = cpuSlow
    this.reasons = [] // the last changes, for whoever reports a problem
    this.reset()
  }

  /** Another match: the level goes back to what the device started with. */
  reset() {
    this.level = this.start
    this.strikes = 0
    this.good = 0
    this.window = null
    this.lastFrame = 0
  }

  /** The loop stopped (nothing to draw): the time until it starts again is not a slow frame. */
  pause() {
    this.lastFrame = 0
    this.window = null
  }

  /**
   * One animation frame. now: its time; cpu: ms spent drawing it (0 when nothing was drawn);
   * busy: whether something was moving. Returns the new level when it changes, otherwise null.
   */
  frame(now, cpu, busy) {
    const w = this.window ||= { since: now, frames: 0, drawn: 0, cpu: 0, gaps: 0, busyGaps: 0, gapFrames: 0, busyFrames: 0 }
    if (this.lastFrame) {
      const gap = Math.min(now - this.lastFrame, 250)
      if (busy) { w.busyGaps += gap; w.busyFrames++ } else { w.gaps += gap; w.gapFrames++ }
    }
    this.lastFrame = now
    w.frames++
    if (cpu > 0) { w.drawn++; w.cpu += cpu }
    if (now - w.since < WINDOW) return null
    this.window = null

    const cpuAvg = w.drawn ? w.cpu / w.drawn : 0
    const busyGap = w.busyFrames >= 8 ? w.busyGaps / w.busyFrames : 0
    const idleGap = w.gapFrames >= 8 ? w.gaps / w.gapFrames : 0
    const why = w.drawn >= 8 && cpuAvg > this.cpuSlow ? `cpu ${cpuAvg.toFixed(1)} ms/frame`
      : busyGap > GAP_SLOW ? `${Math.round(1000 / busyGap)} fps in action`
      : idleGap > GAP_IDLE_SLOW ? `${Math.round(1000 / idleGap)} fps at rest`
      : null
    if (why) { this.strikes++; this.good = 0 } else { this.strikes = 0; this.good++ }

    if (this.strikes >= SLOW_WINDOWS && this.level < FLOOR) {
      this.strikes = 0
      return this.change(this.level + 1, why, now)
    }
    if (this.good >= RECOVER && this.level > this.start) {
      this.good = 0
      return this.change(this.level - 1, 'frames good again', now)
    }
    return null
  }

  change(level, why, now) {
    this.level = level
    this.reasons = [...this.reasons.slice(-9), { at: Math.round(now), level, why }]
    return level
  }
}

/**
 * Lost WebGL contexts. One now and then is normal (a driver reset, too many tabs): the stage builds
 * itself again. Only LOSSES of them within SPAN mean the browser will not let it draw.
 */
export const LOSSES = 3
export const SPAN = 120000

export class Losses {
  constructor() { this.times = [] }
  /** Records one; returns whether it is time to stop trying. */
  add(now) {
    this.times = [...this.times.filter(t => now - t < SPAN), now]
    return this.times.length >= LOSSES
  }
}
