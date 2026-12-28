import { gsap } from 'gsap'
import { CUES } from './cues/index.js'
import { OPS } from './ops/index.js'
import { combatSettings } from './settings.js'
import { presenter } from './presenter.js'
import { vfx } from '../vfx/target.js'

/*
 * The director: takes a score and a scene (who, where, how hard: see scene.js) and plays it as one
 * GSAP timeline, which also starts what Pixi, Three, the sound and the balloons do, each at its time.
 *
 * It never decides anything about the match. Its one duty to the rules is onImpact: called once,
 * at impactMs, whatever happens. Without a score, with the tab hidden, with an effect that fails,
 * with the timeline stopped because the page is in the background, it is still called (a timer
 * stands behind the timeline). What comes after the impact plays until totalMs and holds nothing.
 *
 * Several scores together (the deaths of an area spell, last words) come one after the other
 * through queue(): past 3 waiting, they play faster.
 */

const running = new Set()
/** The last run started, for the studio's controls. */
let last = null
const listeners = new Set()
/** How many queued scores have not started yet. */
let waiting = 0
const RUSH = 1.75 // how much faster the queue plays when it is long
const SLACK = 150 // ms the timer behind the timeline gives it before it acts in its place

const now = () => (typeof performance !== 'undefined' ? performance.now() : Date.now())
const hidden = () => typeof document !== 'undefined' && document.hidden

function report(error, where) {
  console.error(`Choreography: ${where}`, error)
}

/** What an op does: whoever shows the fight may do it its own way (presenter.js), else the common one. */
const opOf = (track, name) => presenter.current?.ops[name] || OPS[track]?.[name] || OPS.any[name]

/** Runs an op of a track; a failing one is skipped, never the rest of the score. */
function runOp(track, entry, scene, run) {
  const op = opOf(track, entry.op)
  if (!op) return
  try {
    // A score about one place (a death) is about whoever stands there, whatever it draws round them
    const { place } = scene, act = () => op(entry, scene, run)
    const animation = place ? vfx.about(place.x, place.y, act) : act()
    // A tween an op makes plays at the speed of its score
    if (animation?.timeScale) { animation.timeScale(run.speed); run.children.push(animation) }
  } catch (error) {
    report(error, `${track}.${entry.op} of ${run.cue.id}`)
  }
}

/**
 * Plays a score. cue: its id or the score itself (the studio passes an edited one).
 * onImpact(run): at impactMs; onDone(run): at totalMs. speed: on top of the player's choice.
 * Returns the run: { cue, scene, timeline, impacted, done, speed }.
 */
function play(cueOrId, scene = {}, { onImpact, onDone, speed = 1, instant = false } = {}) {
  const cue = typeof cueOrId === 'string' ? CUES[cueOrId] : cueOrId
  const run = { cue, scene, timeline: null, impacted: false, done: false, timers: [], children: [], started: now(), speed: combatSettings.timeScale * speed }
  run.impact = () => {
    if (run.impacted) return
    run.impacted = true
    run.impactedAt = now()
    try { onImpact?.(run) } catch (error) { report(error, 'onImpact') }
  }
  run.finish = () => {
    if (run.done) return
    run.impact()
    run.done = true
    running.delete(run)
    run.timers.forEach(clearTimeout)
    try { onDone?.(run) } catch (error) { report(error, 'onDone') }
  }
  // Nothing to show, or nobody to see it: straight to the end
  if (!cue || instant || hidden()) { run.finish(); return run }

  try {
    const timeline = gsap.timeline({ onComplete: run.finish })
    run.timeline = timeline
    for (const [track, entries] of Object.entries(cue.tracks || {})) {
      for (const entry of entries) timeline.call(runOp, [track, entry, scene, run], entry.at / 1000)
    }
    // After the ops of the same instant, so that the blow is drawn when its result arrives
    timeline.call(run.impact, null, cue.impactMs / 1000)
    timeline.set({}, {}, cue.totalMs / 1000)
    timeline.timeScale(run.speed)
  } catch (error) {
    report(error, `building ${cue.id}`)
  }
  // Behind the timeline: a page in the background has no frames, and the match must go on
  run.timers.push(setTimeout(run.impact, cue.impactMs / run.speed + SLACK))
  run.timers.push(setTimeout(() => { run.timeline?.kill(); run.finish() }, cue.totalMs / run.speed + SLACK * 3))
  running.add(run)
  last = run
  listeners.forEach(listener => listener(run))
  return run
}

/** Stops a run before its impact (the board went away); after the impact it plays on. */
function cancel(run) {
  if (!run || run.done) return
  if (run.impacted) return
  run.timeline?.kill()
  run.children.forEach(child => child.kill?.())
  run.timers.forEach(clearTimeout)
  run.done = true
  running.delete(run)
}

/** Everything that is playing goes to its end at once: the results arrive, the effects are dropped. */
function finishAll() {
  for (const run of [...running]) {
    run.timeline?.kill()
    run.children.forEach(child => child.progress?.(1))
    run.finish()
  }
  presenter.current?.settle?.()
}

let free = 0 // when the queue can start the next one (ms, performance.now)
/**
 * A score that does not block the match, after the ones queued before it: `gap` ms after the last
 * one started (the deaths of one blow come close together). Past 3 waiting, all of them play faster.
 */
function queue(cueOrId, scene, { gap = 0, ...options } = {}) {
  waiting++
  const startAt = Math.max(now(), free)
  free = startAt + gap / (waiting > 3 ? RUSH : 1)
  const start = () => {
    waiting = Math.max(0, waiting - 1)
    return play(cueOrId, scene, { ...options, speed: (options.speed || 1) * (waiting > 3 ? RUSH : 1) })
  }
  const delay = startAt - now()
  if (delay <= 1 || hidden()) start()
  else setTimeout(start, delay)
}

if (typeof document !== 'undefined') {
  // A page that leaves the screen finishes what it was showing: on coming back, the board is as it is
  document.addEventListener('visibilitychange', () => { if (document.hidden) finishAll() })
}

export const director = {
  play,
  cancel,
  queue,
  finishAll,
  /** ms a score takes on screen until its impact, at the player's speed. */
  impactIn: (id) => (CUES[id]?.impactMs || 0) / combatSettings.timeScale,
  /** ms of real time for ms written in a score. */
  real: (ms) => ms / combatSettings.timeScale,
  get running() { return [...running] },
  get last() { return last },
  /** Called with each run that starts (the studio). */
  onPlay(listener) { listeners.add(listener); return () => listeners.delete(listener) },
}
