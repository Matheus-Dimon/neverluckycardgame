/*
 * Measures the animations in the scenario of docs/perf-animacoes.md (utils/perfScenario.js):
 *   npm run build && node scripts/perf/measure.mjs [desktop|phone|WxH] [label]
 * Q=0|1|2 forces the quality level (2: the low one); STRESS=1 adds 50 moves in a row and the heap
 * before and after them. Errors thrown in the page and how late each score's impact was are counted.
 * DIST=<folder> measures another build (the one from before a change, kept aside). ENGINE=1 measures the
 * proof scene of the battlefield engine (npm run studio, ?studio&engine): the same match and the same blows,
 * made on the board of today, which goes on under it, unseen, and costs what it costs.
 * FIELD=1 measures the match itself with the engine drawing its field (?perf&engine), clicked through the hall.
 * How busy the machine was before the run goes in the result: a busy one makes the numbers worthless.
 * Serves dist/ with `vite preview`, opens it in a headless Edge (or Chrome) driven by the DevTools
 * protocol (browser.mjs), fills the board and records: fps and frame times (requestAnimationFrame) at rest and
 * during attacks, long tasks, canvases and WebGL contexts, holograms' draw calls and Pixi objects,
 * and the size (gzip) of the JS and CSS the match downloaded.
 * Every host but localhost is unreachable to the browser: nothing is sent anywhere.
 * Prints one JSON line; docs/perf-animacoes.md keeps them.
 */
import { readFileSync } from 'node:fs'
import { cpus } from 'node:os'
import { join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { gzipSync } from 'node:zlib'
import { fillBoard, session, sleep, until, viewOf } from './browser.mjs'

const root = fileURLToPath(new URL('../..', import.meta.url))
const profile = process.argv[2] || 'desktop'
const label = process.argv[3] || ''
const PORT = 4178, DEBUG = 9333
const ENGINE = !!process.env.ENGINE, FIELD = !!process.env.FIELD
const DIST = resolve(root, process.env.DIST || (ENGINE ? 'dist-studio' : 'dist'))
const VIEW = viewOf(profile)
const harness = session({ port: PORT, debug: DEBUG })

/** How busy the machine is with everything else, in % over `ms`: measured before anything of ours starts. */
async function busy(ms = 4000) {
  const read = () => cpus().reduce((a, { times }) => ({ idle: a.idle + times.idle, all: a.all + Object.values(times).reduce((x, y) => x + y, 0) }), { idle: 0, all: 0 })
  const before = read()
  await sleep(ms)
  const after = read()
  return Math.round(100 * (1 - (after.idle - before.idle) / (after.all - before.all)))
}

/** What the match downloaded of the build's own code (JS and CSS), with the size gzip gives each. */
function bundleOf(paths) {
  const sum = { files: 0, jsKB: 0, jsGzipKB: 0, cssKB: 0, cssGzipKB: 0, names: [] }
  for (const path of new Set(paths)) {
    const kind = path.endsWith('.js') ? 'js' : path.endsWith('.css') ? 'css' : null
    if (!kind) continue
    const bytes = readFileSync(join(DIST, path))
    sum.files++
    sum[`${kind}KB`] += bytes.length / 1024
    sum[`${kind}GzipKB`] += gzipSync(bytes, { level: 9 }).length / 1024
    sum.names.push(path.replace('/assets/', ''))
  }
  for (const key of ['jsKB', 'jsGzipKB', 'cssKB', 'cssGzipKB']) sum[key] = Math.round(sum[key] * 10) / 10
  sum.names.sort()
  return sum
}

/* ── In the page: frame times over `ms`, while `during` runs ── */
const SAMPLE = (ms, during = '') => `(async () => {
  const frames = [], long = []
  const obs = new PerformanceObserver(l => l.getEntries().forEach(e => long.push(Math.round(e.duration))))
  try { obs.observe({ type: 'longtask', buffered: false }) } catch {}
  let last = performance.now(), stop = false
  const loop = (t) => { frames.push(t - last); last = t; if (!stop) requestAnimationFrame(loop) }
  requestAnimationFrame(loop)
  const work = (async () => { ${during} })()
  await new Promise(r => setTimeout(r, ${ms}))
  stop = true; obs.disconnect(); const did = await work
  frames.shift()
  const sorted = [...frames].sort((a, b) => a - b)
  const avg = frames.length ? frames.reduce((a, b) => a + b, 0) / frames.length : ${ms}
  return {
    frames: frames.length,
    fps: +(1000 / avg).toFixed(1),
    p95: sorted.length ? +sorted[Math.floor(sorted.length * 0.95)].toFixed(1) : null,
    worst: sorted.length ? +sorted.at(-1).toFixed(1) : null,
    over50: frames.filter(f => f > 50).length,
    longTasks: long.length, longestTask: long.length ? Math.max(...long) : 0,
    holo: window.__nlPerf.holograms().stage, pixi: window.__nlPerf.pixiCount(), engine: window.__nlEngine?.diagnostics() ?? window.__nlPerf.engine?.() ?? undefined, did,
  }
})()`

// Attacks, one every 1.4 s: one of mine (still able) at an enemy melee unit, the row anybody may strike
// (before 2026-12-27 it aimed at any unit and the rules refused every blow: nothing was measured)
const ATTACKS = `
  const life = () => { const s = window.__nlPerf.state(); return [...s.player2.field.melee, ...s.player2.field.ranged].reduce((a, c) => a + c.defense, 0) }
  const before = life(), seen = []
  let i = 0
  for (; i < 6; i++) {
    const mine = [...document.querySelectorAll('.board-bottom .card.card-field.unit-attackable')]
    const theirs = [...document.querySelectorAll('.board-top .lane-melee .card.card-field')]
    if (!mine.length || !theirs.length) break
    mine[0].click(); await new Promise(r => setTimeout(r, 120)); theirs[i % theirs.length].click()
    await new Promise(r => setTimeout(r, 60)); seen.push(window.__nlPerf.state().animation?.active ? window.__nlPerf.state().animation.cue || 'active-no-cue' : 'none')
    await new Promise(r => setTimeout(r, 1340))
  }
  return { attacks: i, lifeLost: before - life(), seen, attackable: document.querySelectorAll('.board-bottom .card.card-field').length }`

// The same blows with no cards on the field: the figures are clicked where they are seen in the hall
const FIELD_ATTACKS = `
  const units = (p) => [...p.field.melee, ...p.field.ranged], state = () => window.__nlPerf.state()
  const life = () => units(state().player2).reduce((a, c) => a + c.defense, 0)
  const press = (id) => { const { x, y } = window.__nlPerf.spot('card:' + id), canvas = document.querySelector('.battlefield canvas'); for (const type of ['pointermove', 'pointerdown', 'pointerup', 'click']) canvas.dispatchEvent(new PointerEvent(type, { clientX: x, clientY: y, pointerType: 'mouse', bubbles: true })) }
  const before = life(), seen = []
  let i = 0
  for (; i < 6; i++) {
    const mine = units(state().player1).filter(c => c.canAttack), theirs = state().player2.field.melee
    if (!mine.length || !theirs.length) break
    press(mine[0].id); await new Promise(r => setTimeout(r, 120)); press(theirs[i % theirs.length].id)
    await new Promise(r => setTimeout(r, 60)); seen.push(state().animation?.active ? state().animation.cue || 'active-no-cue' : 'none')
    await new Promise(r => setTimeout(r, 1340))
  }
  return { attacks: i, lifeLost: before - life(), seen, attackable: units(state().player1).length }`

// A unit from the hand: the long tasks around its arrival (relief built, figure made)
const SUMMON = `
  const card = [...document.querySelectorAll('.hand .card:not(.card-spell)')][0]
  card?.click()`

/* The mouse going round over the field: the engine's camera follows it, at every frame */
const SWEEP = `
  const engine = window.__nlEngine.engine(), until = performance.now() + 3800
  while (performance.now() < until) { engine.look(Math.sin(performance.now() / 400), Math.cos(performance.now() / 500)); await new Promise(r => requestAnimationFrame(r)) }
  engine.look()`

/* The engine's own cost of a frame, drawn whole and waited for (processor and card together, ms) */
const FRAME_COST = `(async () => {
  const engine = window.__nlEngine.engine(), gl = engine.renderer.getContext(), pixel = new Uint8Array(4), times = []
  engine.stop()
  for (let i = 0; i < 120; i++) {
    const from = performance.now()
    engine.draw(from)
    gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, pixel)
    times.push(performance.now() - from)
    if (i % 10 === 9) await new Promise(r => setTimeout(r, 0))
  }
  engine.start()
  times.sort((a, b) => a - b)
  return { median: +times[60].toFixed(2), p95: +times[114].toFixed(2) }
})()`

/* ── Where the main thread's time goes during `during`: PROFILE=idle|appear|attack|summon ── */
async function profiled(cdp, phase, during) {
  if (!(process.env.PROFILE || '').split(',').includes(phase)) return during()
  console.log(`── profile: ${phase}`)
  await cdp.send('Profiler.enable')
  await cdp.send('Profiler.setSamplingInterval', { interval: 500 })
  await cdp.send('Profiler.start')
  const value = await during()
    const { profile: prof } = await cdp.send('Profiler.stop')
    const self = new Map()
    const dt = prof.timeDeltas, byId = new Map(prof.nodes.map(n => [n.id, n]))
    prof.samples.forEach((id, i) => {
      const f = byId.get(id).callFrame
      const key = `${f.functionName || '(anon)'} ${f.url.split('/').pop()}:${f.lineNumber + 1}`
      self.set(key, (self.get(key) || 0) + (dt[i] || 0) / 1000)
    })
    console.log('self time:\n' + [...self].sort((a, b) => b[1] - a[1]).slice(0, 25).map(([k, v]) => `${v.toFixed(0).padStart(6)} ms  ${k}`).join('\n'))
    // And with what each one calls (inclusive), for the game's own functions
    const hits = new Map()
    prof.samples.forEach((id, i) => hits.set(id, (hits.get(id) || 0) + (dt[i] || 0) / 1000))
    const parent = new Map()
    for (const n of prof.nodes) for (const c of n.children || []) parent.set(c, n.id)
    const total = new Map()
    for (const [id, ms] of hits) {
      const seen = new Set()
      for (let n = id; n != null; n = parent.get(n)) {
        const f = byId.get(n).callFrame
        if (!f.url.includes('/assets/')) continue
        const key = `${f.functionName || '(anon)'} ${f.url.split('/').pop()}:${f.lineNumber + 1}`
        if (seen.has(key)) continue
        seen.add(key)
        total.set(key, (total.get(key) || 0) + ms)
      }
    }
    console.log('total time:\n' + [...total].sort((a, b) => b[1] - a[1]).slice(0, 30).map(([k, v]) => `${v.toFixed(0).padStart(6)} ms  ${k}`).join('\n'))
  return value
}

/** The graphics card, and every canvas on the page. */
async function drawnOn(cdp) {
  const gpu = await cdp.evaluate(`(() => { const c = document.createElement('canvas').getContext('webgl'); const i = c && c.getExtension('WEBGL_debug_renderer_info'); return i ? c.getParameter(i.UNMASKED_RENDERER_WEBGL) : 'unknown' })()`)
  const canvases = await cdp.evaluate(`[...document.querySelectorAll('canvas')].filter(c => c.isConnected && c.width * c.height > 4096).map(c => ({
    css: c.className || c.parentElement?.className || 'canvas', size: c.width + 'x' + c.height,
    webgl: !!(c.getContext('webgl2') || c.getContext('webgl')), shown: getComputedStyle(c).display !== 'none' }))`)
  return { gpu, canvases }
}

/** How late each impact came against its score (ms), from the director's runs. */
const syncOf = (cdp) => cdp.evaluate('({ ...(window.__nlPerf.choreo?.() || {}), hidden: document.hidden, visibility: document.visibilityState })')
const loadedIn = (cdp) => cdp.evaluate(`performance.getEntriesByType('resource').map(e => new URL(e.name).pathname).filter(p => p.startsWith('/assets/'))`)
const errorsOf = (cdp) => ({ count: cdp.errors.length, first: [...new Set(cdp.errors)].slice(0, 5) })
const heading = (machine) => ({ at: new Date().toISOString(), label, profile, level: process.env.Q ?? 'auto', viewport: `${VIEW.width}x${VIEW.height}@${VIEW.deviceScaleFactor}`, machine })

/* The proof scene of the engine: how long it takes to stand, the page at rest, what a frame costs, and the same blows as the cards */
async function engineScene(cdp, machine) {
  const from = Date.now()
  await until(() => cdp.evaluate('window.__nlEngine?.ready === true'), 90000, 'the engine')
  const appear = { ms: Date.now() - from }
  await sleep(3000)
  const { gpu, canvases } = await drawnOn(cdp)
  const idle = await profiled(cdp, 'idle', () => cdp.evaluate(SAMPLE(8000)))
  const mouse = VIEW.mobile ? null : await cdp.evaluate(SAMPLE(4000, SWEEP))
  const frame = await cdp.evaluate(FRAME_COST)
  const attack = await profiled(cdp, 'attack', () => cdp.evaluate(SAMPLE(9000, ATTACKS)))
  const sync = await syncOf(cdp)
  const paths = await loadedIn(cdp)
  console.log(JSON.stringify({
    ...heading(machine), gpu, webglCanvases: canvases.filter(c => c.webgl).length, canvases, appear, idle, mouse, frame, attack, sync,
    own: bundleOf(paths.filter(p => /\/engine-/.test(p))), errors: errorsOf(cdp),
  }))
  await cdp.send('Browser.close').catch(() => {})
  cdp.close()
}

async function main() {
  const machine = { busyBefore: await busy() }
  await harness.preview(root, DIST)
  const cdp = await harness.launch(VIEW)
  // Every request of the page is kept, for the size of the match's code (the default list is short)
  await cdp.send('Page.addScriptToEvaluateOnNewDocument', { source: 'performance.setResourceTimingBufferSize(3000)' })
  const level = /^[012]$/.test(process.env.Q || '') ? `&q=${process.env.Q}` : ''
  await cdp.send('Page.navigate', { url: `http://localhost:${PORT}/?${ENGINE ? 'studio&engine' : FIELD ? 'perf&engine' : 'perf&engine=0'}${level}` })
  if (ENGINE) { await engineScene(cdp, machine); return }
  // From the board filling until every figure stands: the long tasks of their arrival
  const standing = FIELD ? 'window.__nlPerf.field() === "engine" && window.__nlPerf.engine().figures >= 30' : 'document.querySelectorAll(".card.card-field").length > 0 && [...document.querySelectorAll(".card.card-field")].every(el => window.__nlPerf.isShown(el.dataset.cardId))'
  await profiled(cdp, 'appear', async () => {
    await fillBoard(cdp, `window.__nlLong = []; new PerformanceObserver(l => l.getEntries().forEach(e => window.__nlLong.push(Math.round(e.duration)))).observe({ type: 'longtask' }); window.__nlFill = performance.now()`)
    await until(() => cdp.evaluate(standing), 60000, 'the holograms').catch(() => null)
  })
  const appear = await cdp.evaluate(`({ ms: Math.round(performance.now() - window.__nlFill), longTasks: window.__nlLong.length, longestTask: Math.max(0, ...window.__nlLong), totalLong: window.__nlLong.reduce((a, b) => a + b, 0) })`)
  await sleep(3000)

  const { gpu, canvases } = await drawnOn(cdp)
  const idle = await profiled(cdp, 'idle', () => cdp.evaluate(SAMPLE(8000)))
  const attack = await profiled(cdp, 'attack', () => cdp.evaluate(SAMPLE(9000, FIELD ? FIELD_ATTACKS : ATTACKS)))
  const summon = await profiled(cdp, 'summon', () => cdp.evaluate(SAMPLE(2500, SUMMON)))
  // 50 moves in a row, the board filled again whenever nobody can strike: the heap must not keep growing
  let stress = null
  if (process.env.STRESS) {
    const heap = async () => { await cdp.send('HeapProfiler.collectGarbage').catch(() => {}); return Math.round((await cdp.send('Runtime.getHeapUsage')).usedSize / 1048576 * 10) / 10 }
    const moves = (n) => cdp.evaluate(`(async () => { let done = 0
      while (done < ${n}) {
        const mine = [...document.querySelectorAll('.board-bottom .card.card-field.unit-attackable')]
        const theirs = [...document.querySelectorAll('.board-top .lane-melee .card.card-field')]
        if (!mine.length || !theirs.length) { window.__nlPerf.fill(); await new Promise(r => setTimeout(r, 1500)); continue }
        mine[0].click(); await new Promise(r => setTimeout(r, 100)); theirs[done % theirs.length].click()
        await new Promise(r => setTimeout(r, 900)); done++
      } return done })()`)
    await moves(10)
    const after10 = await heap()
    await moves(40)
    await sleep(3000)
    const after50 = await heap()
    stress = { moves: 50, heapAfter10MB: after10, heapAfter50MB: after50 }
  }
  const sync = await syncOf(cdp)
  const bundle = bundleOf(await loadedIn(cdp))
  const result = {
    ...heading(machine), gpu,
    webglCanvases: canvases.filter(c => c.webgl).length, canvases, appear, idle, attack, summon, stress, sync, bundle,
    errors: errorsOf(cdp),
  }
  console.log(JSON.stringify(result))
  await cdp.send('Browser.close').catch(() => {})
  cdp.close()
}

main().then(() => { harness.cleanup(); setTimeout(() => process.exit(0), 300) }, (error) => { console.error(error); harness.cleanup(); setTimeout(() => process.exit(1), 300) })
