/*
 * The pieces shared by the tools that drive the game in a headless browser (measure.mjs and
 * ../arte/shoot.mjs): a `vite preview` of a build, Edge or Chrome with the real GPU and every host
 * but localhost unreachable, a tiny DevTools-protocol client, and the cleanup of all of it.
 */
import { spawn, spawnSync } from 'node:child_process'
import { existsSync, mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

const BROWSERS = [
  'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
  'C:/Program Files/Microsoft/Edge/Application/msedge.exe',
  'C:/Program Files/Google/Chrome/Application/chrome.exe',
  '/usr/bin/google-chrome', '/usr/bin/chromium',
]

export const sleep = (ms) => new Promise(r => setTimeout(r, ms))

export async function until(fn, ms = 20000, what = 'condition') {
  const end = Date.now() + ms
  while (Date.now() < end) { try { const v = await fn(); if (v) return v } catch { /* not yet */ } await sleep(250) }
  throw new Error(`Timed out waiting for ${what}`)
}

/** Starts the processes of one session; cleanup() takes them all down, and runs on exit. */
export function session({ port, debug, prefix = 'nl-perf-' }) {
  const browserPath = process.env.BROWSER || BROWSERS.find(existsSync)
  if (!browserPath) throw new Error('No Edge or Chrome found (set BROWSER)')
  const children = [], profiles = []
  let cleaned = false
  function cleanup() {
    if (cleaned) return
    cleaned = true
    // The browser and the preview start processes of their own: the whole tree goes. Edge's first
    // process leaves at once, so the one listening on the debugging port is looked up as well.
    if (process.platform === 'win32') {
      const net = spawnSync('netstat', ['-ano'], { encoding: 'utf8' }).stdout || ''
      for (const line of net.split('\n')) {
        const m = line.match(new RegExp(`:(${debug}|${port})\\s+\\S+\\s+LISTENING\\s+(\\d+)`))
        if (m) spawnSync('taskkill', ['/T', '/F', '/PID', m[2]], { stdio: 'ignore' })
      }
    }
    for (const c of children) {
      try {
        if (process.platform === 'win32') spawnSync('taskkill', ['/T', '/F', '/PID', String(c.pid)], { stdio: 'ignore' })
        else c.kill('SIGKILL')
      } catch { /* gone */ }
    }
    // Right away, trying again while Windows lets go of the files: the process leaves soon after this
    for (const dir of profiles) try { rmSync(dir, { recursive: true, force: true, maxRetries: 20, retryDelay: 150 }) } catch { /* locked */ }
  }
  process.on('exit', cleanup)

  /** `vite preview` of the build in `outDir` (dist by default; absolute, or from the root). */
  async function preview(root, outDir = 'dist') {
    // BROWSER=none: without it vite.config.js (server.open) opens a tab in the player's own browser
    const child = spawn(process.execPath, [join(root, 'node_modules/vite/bin/vite.js'), 'preview', '--port', String(port), '--strictPort', '--outDir', outDir], { cwd: root, stdio: 'ignore', env: { ...process.env, BROWSER: 'none' } })
    children.push(child)
    await until(async () => (await fetch(`http://localhost:${port}/`)).ok, 30000, 'vite preview')
  }

  /**
   * The browser, on about:blank, with a DevTools-protocol client on it. One that is still closing answers
   * on the same port: it is waited out, and each one gets a profile of its own.
   */
  async function launch(view, extraFlags = []) {
    const answers = () => fetch(`http://127.0.0.1:${debug}/json/version`).then(() => true, () => false)
    await until(async () => !(await answers()), 20000, 'the last browser to close')
    const userDir = mkdtempSync(join(tmpdir(), prefix))
    profiles.push(userDir)
    const browser = spawn(browserPath, [
      '--headless=new', `--remote-debugging-port=${debug}`, `--user-data-dir=${userDir}`,
      '--no-first-run', '--no-default-browser-check', '--disable-extensions', '--mute-audio',
      '--enable-gpu', '--ignore-gpu-blocklist', '--use-angle=d3d11',
      '--host-resolver-rules=MAP * ~NOTFOUND , EXCLUDE localhost',
      `--window-size=${view.width},${view.height}`, ...extraFlags, 'about:blank',
    ], { stdio: 'ignore' })
    children.push(browser)
    const cdp = await connect(debug)
    await cdp.send('Emulation.setDeviceMetricsOverride', view)
    if (view.mobile) await cdp.send('Emulation.setTouchEmulationEnabled', { enabled: true })
    await cdp.send('Page.enable')
    await cdp.send('Runtime.enable')
    return cdp
  }

  return { preview, launch, cleanup }
}

/* ── A tiny DevTools-protocol client ── */
async function connect(debug) {
  const list = await until(async () => (await fetch(`http://127.0.0.1:${debug}/json/list`)).json(), 20000, 'the browser')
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
  // A browser that goes away takes its answers with it: whoever waits for one is told
  let gone = false
  ws.onclose = () => { gone = true; for (const { fail } of pending.values()) fail(new Error('The browser closed')); pending.clear() }
  const send = (method, params = {}) => new Promise((ok, fail) => {
    if (gone) { fail(new Error('The browser closed')); return }
    const n = ++id
    pending.set(n, { ok, fail })
    ws.send(JSON.stringify({ id: n, method, params }))
  })
  const evaluate = async (expression) => {
    const r = await send('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true })
    if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description || r.exceptionDetails.text)
    return r.result.value
  }
  return { send, evaluate, errors, close: () => ws.close() }
}

/** desktop (1366×768), phone (390×844 at 3×, touch) or a size WxH. */
export function viewOf(profile) {
  const sized = profile.match(/^(\d+)x(\d+)$/)
  if (sized) {
    const width = Number(sized[1]), height = Number(sized[2])
    return { width, height, deviceScaleFactor: Math.min(width, height) < 600 ? 3 : Math.min(width, height) < 900 ? 2 : 1, mobile: Math.min(width, height) < 900 }
  }
  return profile === 'phone' ? { width: 390, height: 844, deviceScaleFactor: 3, mobile: true } : { width: 1366, height: 768, deviceScaleFactor: 1, mobile: false }
}

/**
 * Fills the board of ?perf once it is on the page, and makes sure it wears the scenario's looks. The board
 * is a chunk of its own and puts on the player's looks when it mounts: filled before that, the scenario
 * would lose its skins and frames, and one run would not be the same scene as the next. The rival plays
 * first, for some seconds: it waits for the player's turn too, so that the deck is always the same.
 */
export async function fillBoard(cdp, before = '') {
  await until(() => cdp.evaluate('!!window.__nlPerf && !!document.querySelector(".board-root .field-row")'), 60000, 'the board')
  await until(() => cdp.evaluate('window.__nlPerf.state().turn === 1'), 60000, "the player's turn")
  await sleep(600)
  await cdp.evaluate(`${before}; window.__nlPerf.fill()`)
  await until(() => cdp.evaluate('document.querySelectorAll(".lane-cards > [data-card-id]").length >= 28'), 30000, 'the full board')
  await until(() => cdp.evaluate(`document.querySelector('.board-bottom')?.dataset.frame === 'frame_solar'`), 5000, 'the looks of the scenario')
}
