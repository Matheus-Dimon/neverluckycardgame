/*
 * Measures the animations in the scenario of docs/perf-animacoes.md (utils/perfScenario.js):
 *   npm run build && node scripts/perf/measure.mjs [desktop|phone|WxH] [label]
 * Q=0|1|2 forces the quality level (2: the low one); STRESS=1 adds 50 moves in a row and the heap
 * before and after them. Errors thrown in the page and how late each score's impact was are counted.
 * Serves dist/ with `vite preview`, opens it in a headless Edge (or Chrome) driven by the DevTools
 * protocol, fills the board and records: fps and frame times (requestAnimationFrame) at rest and
 * during attacks, long tasks, canvases and WebGL contexts, holograms' draw calls and Pixi objects.
 * Every host but localhost is unreachable to the browser: nothing is sent anywhere.
 * Prints one JSON line; docs/perf-animacoes.md keeps them.
 */
import { spawn, spawnSync } from 'node:child_process'
import { existsSync, mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = fileURLToPath(new URL('../..', import.meta.url))
const profile = process.argv[2] || 'desktop'
const label = process.argv[3] || ''
const PORT = 4178, DEBUG = 9333
// desktop, phone, or a size WxH (a phone when under 900 px wide or tall: touch, 3x pixels... or 2x for a tablet)
const sized = profile.match(/^(\d+)x(\d+)$/)
const VIEW = sized
  ? (([w, h]) => ({ width: w, height: h, deviceScaleFactor: Math.min(w, h) < 600 ? 3 : Math.min(w, h) < 900 ? 2 : 1, mobile: Math.min(w, h) < 900 }))([Number(sized[1]), Number(sized[2])])
  : profile === 'phone' ? { width: 390, height: 844, deviceScaleFactor: 3, mobile: true } : { width: 1366, height: 768, deviceScaleFactor: 1, mobile: false }

const BROWSERS = [
  'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
  'C:/Program Files/Microsoft/Edge/Application/msedge.exe',
  'C:/Program Files/Google/Chrome/Application/chrome.exe',
  '/usr/bin/google-chrome', '/usr/bin/chromium',
]
const browserPath = process.env.BROWSER || BROWSERS.find(existsSync)
if (!browserPath) throw new Error('No Edge or Chrome found (set BROWSER)')

const sleep = (ms) => new Promise(r => setTimeout(r, ms))
const children = []
const userDir = mkdtempSync(join(tmpdir(), 'nl-perf-'))
let cleaned = false
function cleanup() {
  if (cleaned) return
  cleaned = true
  // The browser and the preview start processes of their own: the whole tree goes. Edge's first
  // process leaves at once, so the one listening on the debugging port is looked up as well.
  if (process.platform === 'win32') {
    const net = spawnSync('netstat', ['-ano'], { encoding: 'utf8' }).stdout || ''
    for (const line of net.split('\n')) {
      const m = line.match(new RegExp(`:(${DEBUG}|${PORT})\\s+\\S+\\s+LISTENING\\s+(\\d+)`))
      if (m) spawnSync('taskkill', ['/T', '/F', '/PID', m[2]], { stdio: 'ignore' })
    }
  }
  for (const c of children) {
    try {
      if (process.platform === 'win32') spawnSync('taskkill', ['/T', '/F', '/PID', String(c.pid)], { stdio: 'ignore' })
      else c.kill('SIGKILL')
    } catch { /* gone */ }
  }
  setTimeout(() => { try { rmSync(userDir, { recursive: true, force: true }) } catch { /* locked */ } }, 1500)
}
process.on('exit', cleanup)

async function until(fn, ms = 20000, what = 'condition') {
  const end = Date.now() + ms
  while (Date.now() < end) { try { const v = await fn(); if (v) return v } catch { /* not yet */ } await sleep(250) }
  throw new Error(`Timed out waiting for ${what}`)
}

/* ── A tiny DevTools-protocol client ── */
async function connect() {
  const list = await until(async () => (await fetch(`http://127.0.0.1:${DEBUG}/json/list`)).json(), 20000, 'the browser')
  const page = list.find(t => t.type === 'page')
  const ws = new WebSocket(page.webSocketDebuggerUrl)
  await new Promise((ok, fail) => { ws.onopen = ok; ws.onerror = fail })
  let id = 0
  const pending = new Map()
  const errors = []
  ws.onmessage = (m) => {
    const msg = JSON.parse(m.data)
    if (msg.id && pending.has(msg.id)) { const { ok, fail } = pending.get(msg.id); pending.delete(msg.id); msg.error ? fail(new Error(msg.error.message)) : ok(msg.result) }
    // What went wrong in the page: thrown, or told to the console as an error
    if (msg.method === 'Runtime.exceptionThrown') errors.push(msg.params.exceptionDetails?.exception?.description?.split('\n')[0] || msg.params.exceptionDetails?.text)
    if (msg.method === 'Runtime.consoleAPICalled' && msg.params.type === 'error') errors.push(msg.params.args.map(a => a.value ?? a.description ?? '').join(' ').split('\n')[0])
  }
  const send = (method, params = {}) => new Promise((ok, fail) => { const n = ++id; pending.set(n, { ok, fail }); ws.send(JSON.stringify({ id: n, method, params })) })
  const evaluate = async (expression) => {
    const r = await send('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true })
    if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description || r.exceptionDetails.text)
    return r.result.value
  }
  return { send, evaluate, errors, close: () => ws.close() }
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
    holo: window.__nlPerf.holograms().stage, pixi: window.__nlPerf.pixiCount(), did,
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

// A unit from the hand: the long tasks around its arrival (relief built, figure made)
const SUMMON = `
  const card = [...document.querySelectorAll('.hand .card:not(.card-spell)')][0]
  card?.click()`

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

async function main() {
  const preview = spawn(process.execPath, [join(root, 'node_modules/vite/bin/vite.js'), 'preview', '--port', String(PORT), '--strictPort'], { cwd: root, stdio: 'ignore' })
  children.push(preview)
  await until(async () => (await fetch(`http://localhost:${PORT}/`)).ok, 30000, 'vite preview')

  const browser = spawn(browserPath, [
    '--headless=new', `--remote-debugging-port=${DEBUG}`, `--user-data-dir=${userDir}`,
    '--no-first-run', '--no-default-browser-check', '--disable-extensions', '--mute-audio',
    '--enable-gpu', '--ignore-gpu-blocklist', '--use-angle=d3d11',
    '--host-resolver-rules=MAP * ~NOTFOUND , EXCLUDE localhost',
    `--window-size=${VIEW.width},${VIEW.height}`, 'about:blank',
  ], { stdio: 'ignore' })
  children.push(browser)
  const cdp = await connect()
  await cdp.send('Emulation.setDeviceMetricsOverride', VIEW)
  if (VIEW.mobile) await cdp.send('Emulation.setTouchEmulationEnabled', { enabled: true })
  await cdp.send('Page.enable')
  await cdp.send('Runtime.enable')
  const level = /^[012]$/.test(process.env.Q || '') ? `&q=${process.env.Q}` : ''
  await cdp.send('Page.navigate', { url: `http://localhost:${PORT}/?perf${level}` })
  await until(() => cdp.evaluate('!!window.__nlPerf'), 30000, 'the perf scenario')
  // From the board filling until every figure stands: the long tasks of their arrival
  const standing = 'document.querySelectorAll(".card.card-field").length > 0 && [...document.querySelectorAll(".card.card-field")].every(el => window.__nlPerf.isShown(el.dataset.cardId))'
  await profiled(cdp, 'appear', async () => {
    await cdp.evaluate(`window.__nlLong = []; new PerformanceObserver(l => l.getEntries().forEach(e => window.__nlLong.push(Math.round(e.duration)))).observe({ type: 'longtask' }); window.__nlFill = performance.now(); window.__nlPerf.fill()`)
    await until(() => cdp.evaluate('document.querySelectorAll(".card.card-field").length >= 28'), 30000, 'the full board')
    await until(() => cdp.evaluate(standing), 60000, 'the holograms').catch(() => null)
  })
  const appear = await cdp.evaluate(`({ ms: Math.round(performance.now() - window.__nlFill), longTasks: window.__nlLong.length, longestTask: Math.max(0, ...window.__nlLong), totalLong: window.__nlLong.reduce((a, b) => a + b, 0) })`)
  await sleep(3000)

  const gpu = await cdp.evaluate(`(() => { const c = document.createElement('canvas').getContext('webgl'); const i = c && c.getExtension('WEBGL_debug_renderer_info'); return i ? c.getParameter(i.UNMASKED_RENDERER_WEBGL) : 'unknown' })()`)
  const canvases = await cdp.evaluate(`[...document.querySelectorAll('canvas')].filter(c => c.isConnected && c.width * c.height > 4096).map(c => ({
    css: c.className || c.parentElement?.className || 'canvas', size: c.width + 'x' + c.height,
    webgl: !!(c.getContext('webgl2') || c.getContext('webgl')), shown: getComputedStyle(c).display !== 'none' }))`)
  const idle = await profiled(cdp, 'idle', () => cdp.evaluate(SAMPLE(8000)))
  const attack = await profiled(cdp, 'attack', () => cdp.evaluate(SAMPLE(9000, ATTACKS)))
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
  // How late each impact came against its score (ms), from the director's runs
  const sync = await cdp.evaluate('({ ...(window.__nlPerf.choreo?.() || {}), hidden: document.hidden, visibility: document.visibilityState })')
  const result = {
    at: new Date().toISOString(), label, profile, level: process.env.Q ?? 'auto', viewport: `${VIEW.width}x${VIEW.height}@${VIEW.deviceScaleFactor}`, gpu,
    webglCanvases: canvases.filter(c => c.webgl).length, canvases, appear, idle, attack, summon, stress, sync,
    errors: { count: cdp.errors.length, first: [...new Set(cdp.errors)].slice(0, 5) },
  }
  console.log(JSON.stringify(result))
  await cdp.send('Browser.close').catch(() => {})
  cdp.close()
}

main().then(() => { cleanup(); setTimeout(() => process.exit(0), 300) }, (error) => { console.error(error); cleanup(); setTimeout(() => process.exit(1), 300) })
