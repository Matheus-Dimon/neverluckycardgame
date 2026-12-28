/*
 * A virtual clock put in the page before anything of the game runs, so that a capture is always taken
 * at the same instant of the same scene: timers, requestAnimationFrame, performance.now, Date.now and
 * Math.random are the page's own, and CSS and Web animations are moved along with them. It runs free
 * (in real time) while the game loads; freeze() stops it, always at the same hour however long the loading
 * took (who sways or breathes does it by the clock), and after that only step(ms) moves it.
 */
export const CLOCK = `(() => {
  if (window.__clock) return
  const realFrame = window.requestAnimationFrame.bind(window)
  const realTimeout = window.setTimeout.bind(window)
  const realNow = performance.now.bind(performance)
  const epoch = Date.now()
  let now = realNow(), last = now, free = true, seq = 1
  const timers = new Map(), frames = new Map()
  const anims = new WeakMap() // animation -> { at, from }: where it was when the clock first saw it
  performance.now = () => now
  Date.now = () => epoch + Math.round(now)
  let seed = 0x6d2b79f5
  Math.random = () => {
    seed = (seed + 0x6d2b79f5) | 0
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
  window.requestAnimationFrame = (fn) => { const id = seq++; frames.set(id, fn); return id }
  window.cancelAnimationFrame = (id) => { frames.delete(id) }
  window.setTimeout = (fn, ms = 0, ...args) => { const id = seq++; timers.set(id, { at: now + Math.max(1, +ms || 0), fn, args }); return id }
  window.setInterval = (fn, ms = 0, ...args) => { const id = seq++, every = Math.max(1, +ms || 0); timers.set(id, { at: now + every, every, fn, args }); return id }
  window.clearTimeout = window.clearInterval = (id) => { timers.delete(id) }

  const endOf = (a) => a.effect?.getComputedTiming?.()
  function syncAnimations() {
    for (const a of document.getAnimations()) {
      if (!anims.has(a)) anims.set(a, { at: now, from: Number(a.currentTime) || 0 })
      const { at, from } = anims.get(a), t = from + (now - at), timing = endOf(a)
      try {
        a.pause()
        if (timing && timing.iterations !== Infinity && t >= timing.endTime) a.finish()
        else a.currentTime = t
      } catch { /* cancelled meanwhile */ }
    }
  }
  function advance(ms) {
    const until = now + ms
    for (;;) {
      let next = null, nextId = 0
      for (const [id, t] of timers) if (t.at <= until && (!next || t.at < next.at || (t.at === next.at && id < nextId))) { next = t; nextId = id }
      if (!next) break
      now = Math.max(now, next.at)
      if (next.every) next.at += next.every
      else timers.delete(nextId)
      try { typeof next.fn === 'function' ? next.fn(...next.args) : new Function(next.fn)() } catch (e) { console.error(e) }
    }
    now = until
    const due = [...frames.values()]
    frames.clear()
    for (const fn of due) { try { fn(now) } catch (e) { console.error(e) } }
    if (!free) syncAnimations()
  }
  const pump = () => {
    const t = realNow()
    if (free) advance(Math.min(100, Math.max(0, t - last)))
    last = t
    realFrame(pump)
  }
  realFrame(pump)
  const wait = (ms) => new Promise(done => realTimeout(done, ms))
  window.__clock = {
    get now() { return now },
    wait, // real time, while the virtual one stands still (React, images, promises)
    freeze(hour = 600000) {
      free = false
      const jump = Math.max(0, hour - now)
      now += jump
      for (const t of timers.values()) t.at += jump // whoever was waiting still waits as long as before
      // Endless animations start over, the others reach their end: the same frame every time
      for (const a of document.getAnimations()) {
        try {
          if (endOf(a)?.iterations === Infinity) { a.pause(); a.currentTime = 0; anims.set(a, { at: now, from: 0 }) }
          else a.finish()
        } catch { /* gone */ }
      }
    },
    async step(ms, frame = 1000 / 60) {
      for (let left = ms; left > 0.001; left -= frame) { advance(Math.min(frame, left)); await wait(0) }
    },
  }
})()`
