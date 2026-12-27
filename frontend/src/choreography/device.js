import { quality } from '../utils/quality.js'
import { director } from './director.js'

/*
 * What the device can do, judged without the holograms: by what it says of itself when the page
 * opens (memory, cores, a small touch screen), and then by the frames the fights themselves get.
 * A fight that runs under about 36 frames a second twice in a row makes the effects one level
 * lighter (utils/quality.js floor), down to the still one; nothing makes them heavier again until
 * the page is opened anew. The holograms' watchdog keeps moving its own level above this floor.
 */
const SLOW_FRAME = 28 // ms: the median frame of a fight above which it counts as slow
const SLOW_RUNS = 2 // in a row

/** The first level, from what the device says: 0 full, 1 lighter, 2 still. */
export function judge(nav = typeof navigator !== 'undefined' ? navigator : {}, screen = typeof window !== 'undefined' ? window : {}) {
  const memory = nav.deviceMemory || 8, cores = nav.hardwareConcurrency || 8
  const small = Math.min(screen.innerWidth || 1200, screen.innerHeight || 800) < 600
  const touch = !!screen.matchMedia?.('(pointer: coarse)')?.matches
  if (memory <= 2 || cores <= 2) return 2
  if (memory <= 4 || cores <= 4 || (small && touch)) return 1
  return 0
}

let slow = 0
const median = (list) => { const sorted = [...list].sort((a, b) => a - b); return sorted[Math.floor(sorted.length / 2)] || 0 }

/** Measures the frames of a run, and makes the effects lighter when the fights are slow. */
function watch(run) {
  if (typeof requestAnimationFrame === 'undefined' || document.hidden || quality.forced !== null) return
  const frames = []
  let last = performance.now()
  const until = last + (run.cue?.totalMs || 0) / (run.speed || 1)
  const step = (now) => {
    frames.push(now - last)
    last = now
    if (now < until && !document.hidden) requestAnimationFrame(step)
    else if (frames.length >= 8) settle(median(frames))
  }
  requestAnimationFrame(step)
}

function settle(frame) {
  slow = frame > SLOW_FRAME ? slow + 1 : 0
  if (slow >= SLOW_RUNS && quality.floor < 2) {
    quality.floor = quality.floor + 1
    slow = 0
  }
}

if (typeof window !== 'undefined' && window.location) {
  quality.floor = judge()
  let watching = 0
  // One fight at a time is enough to know: the others of the same moment would only repeat it
  director.onPlay(run => {
    const now = performance.now()
    if (now < watching) return
    watching = now + (run.cue?.totalMs || 0)
    watch(run)
  })
}
