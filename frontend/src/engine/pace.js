/*
 * The level the scene runs at (budget.js), and who moves it: what the device was judged at and what the
 * fights themselves measure (choreography/device.js, through quality.floor), then the frames this page
 * really makes while the field is drawn (holograms/watchdog.js, the one that looks after the holograms).
 * There is one level for everything that draws: it is written in utils/quality.js, where the effects read it.
 */
import { Watchdog } from '../holograms/watchdog.js'
import { quality } from '../utils/quality.js'

/* ms of our own work for a frame: the whole field is in it, and at rest only half the frames are drawn */
const CPU_SLOW = 12

export class Pace {
  constructor() {
    this.watchdog = new Watchdog(quality.floor, { cpuSlow: CPU_SLOW })
    quality.level = this.watchdog.level
    this.level = quality.level // the level of now: a forced one (the studio, ?perf&q=) goes over all the others
    this.falls = {}
  }

  /** An animation frame; cpu: the ms we spent drawing in it, 0 when nothing was. Returns the new level when it changes, or null. */
  frame(now, cpu) {
    const { watchdog } = this, before = watchdog.level
    // Whatever is on screen, under 30 frames a second is slow: the field is the whole page
    const next = watchdog.frame(now, cpu, true)
    if (next > before) {
      // The second time it falls to a level it stays there: going up and down is worse to look at than either
      this.falls[next] = (this.falls[next] || 0) + 1
      if (this.falls[next] > 1) watchdog.start = next
    }
    // The fights found the device slower than it says: that is where it starts from now on
    if (quality.floor > watchdog.start) { watchdog.start = quality.floor; watchdog.level = Math.max(watchdog.level, watchdog.start) }
    quality.level = watchdog.level
    return this.read()
  }

  /** The level somebody else may have moved. */
  read() {
    if (quality.level === this.level) return null
    this.level = quality.level
    return this.level
  }

  /** Whether it may still get better: then the frames are worth measuring even with nothing to draw. */
  get climbing() { return quality.forced === null && this.watchdog.level > this.watchdog.start }

  /** The loop stopped (nothing to draw, or the page is hidden): that time is not a slow frame. */
  pause() { this.watchdog.pause() }

  get reasons() { return this.watchdog.reasons }
}
