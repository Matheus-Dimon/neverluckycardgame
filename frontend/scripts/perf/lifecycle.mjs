/*
 * What the battlefield engine has to do on a real page besides drawing well:
 *   npm run studio && node scripts/perf/lifecycle.mjs [desktop|phone] [pointer|life]
 * The proof scene (?studio&engine) goes through a hidden browser (browser.mjs) and is asked for: who is
 * under the pointer and what is told of them, choosing and aiming, every level and reduced motion with the
 * scene open, the page out of sight, being closed and opened again and again (the WebGL contexts, listeners,
 * nodes and memory counted), a context that is lost and comes back, and one that is lost for good, when
 * the field of the cards has to take its place. One line per check; it leaves with 1 if any of them failed.
 * Nothing here is a measure of speed: it may run on a busy machine, and the parts at the same time
 * (pointer: who is under it, choosing and aiming; life: all the rest; both by default).
 */
import { fileURLToPath } from 'node:url'
import { session, sleep, until, viewOf } from './browser.mjs'

const root = fileURLToPath(new URL('../..', import.meta.url))
const [profile = 'desktop', part = 'all'] = process.argv.slice(2)
const VIEW = viewOf(profile), TOUCH = VIEW.mobile
const PORT = 4171 + (TOUCH ? 2 : 0) + (part === 'life' ? 1 : 0)
const ROUNDS = 6 // times it is closed and opened again
const HEAP_PER_ROUND = 0.8 // MB each round may add, once the caches are full

let failed = 0
const began = Date.now()
const check = (what, ok, detail = '') => { if (!ok) failed++; console.log(`${ok ? 'ok    ' : 'NOT OK'} ${String(Math.round((Date.now() - began) / 1000)).padStart(3)} s  ${what}${detail !== '' ? ` (${detail})` : ''}`) }

/* Every WebGL context made on the page, without holding any */
const WATCH = `(() => {
  const made = window.__nlContexts = [], own = HTMLCanvasElement.prototype.getContext
  HTMLCanvasElement.prototype.getContext = function (kind, ...rest) {
    const context = own.call(this, kind, ...rest)
    if (context && /^webgl/.test(kind) && !made.some(r => r.deref() === context)) made.push(new WeakRef(context))
    return context
  }
})()`
/* What the checks ask the page */
const HELP = `(() => {
  const engine = () => window.__nlEngine.engine()
  const page = () => engine().canvas.getBoundingClientRect()
  // The panel of the studio is not in the game: it is there to be pressed by the checks, not to cover the field
  document.querySelector('[data-nl-shot-hide]').style.cssText += ';opacity:0;pointer-events:none'
  window.__nlCheck = {
    // Where a unit is certainly the one under the pointer: its own numbers; a hero, its chest
    spot(id) {
      const box = engine().places.find(b => b.id === id), p = page(), n = box.numbers, f = box.figure
      const x = n ? n.left + 4 : (f.left + f.right) / 2, y = n ? (n.top + n.bottom) / 2 : f.top + (f.bottom - f.top) * 0.45
      const over = [[x, y], n && [n.right - 4, y], [(f.left + f.right) / 2, f.top + 8]].filter(Boolean).map(([x, y]) => document.elementFromPoint(p.left + x, p.top + y)).find(el => el !== engine().canvas)
      return { x: p.left + x, y: p.top + y, free: !over, under: over && String(over.className?.baseVal ?? over.className) }
    },
    told: () => document.querySelector('.floating-info strong')?.textContent ?? null,
    inside: () => { const r = document.querySelector('.floating-info')?.getBoundingClientRect(); return !!r && r.left >= 0 && r.top >= 0 && r.right <= innerWidth && r.bottom <= innerHeight },
    press: (text) => { const b = [...document.querySelectorAll('[data-nl-shot-hide] button')].find(b => b.textContent === text); b.click(); return !!b },
    hide(hidden) { Object.defineProperty(document, 'hidden', { configurable: true, get: () => hidden }); document.dispatchEvent(new Event('visibilitychange')) },
    // The picture as numbers: how light each part of a coarse grid is
    look() {
      const e = engine(), gl = e.renderer.getContext(), w = gl.drawingBufferWidth, h = gl.drawingBufferHeight, all = new Uint8Array(w * h * 4), cells = new Float64Array(96), count = new Float64Array(96)
      e.draw(performance.now()); gl.readPixels(0, 0, w, h, gl.RGBA, gl.UNSIGNED_BYTE, all)
      for (let y = 0; y < h; y += 3) for (let x = 0; x < w; x += 3) { const c = Math.floor(y / h * 8) * 12 + Math.floor(x / w * 12), i = (y * w + x) * 4; cells[c] += all[i] * 0.3 + all[i + 1] * 0.59 + all[i + 2] * 0.11; count[c]++ }
      return [...cells].map((v, i) => Math.round(v / count[i]))
    },
  }
  return true
})()`
const alike = (a, b) => Math.max(...a.map((v, i) => Math.abs(v - b[i])))

async function main() {
  const harness = session({ port: PORT, debug: PORT + 5000, prefix: 'nl-life-' })
  try {
    await harness.preview(root, 'dist-studio')
    const cdp = await harness.launch(VIEW), run = (js) => cdp.evaluate(js)
    await cdp.send('Performance.enable')
    await cdp.send('Page.addScriptToEvaluateOnNewDocument', { source: WATCH })
    await cdp.send('Page.navigate', { url: `http://localhost:${PORT}/?studio&engine&q=0&spent` })
    const ready = (what) => until(() => run('window.__nlEngine?.ready === true'), 90000, what)
    await ready('the engine')
    await run(HELP)
    await sleep(800)
    const diagnostics = () => run('window.__nlEngine.diagnostics()')
    const engine = (js) => run(`(() => { const e = window.__nlEngine.engine(); return ${js} })()`)

    if (part !== 'life') await pointer()
    if (part !== 'pointer') await life()
    const said = [...new Set(cdp.errors)].filter(e => !/context (was )?lost/i.test(e))
    check('the page had no error', !said.length, said.slice(0, 4).join(' | '))
    await cdp.send('Browser.close').catch(() => {})
    cdp.close()

    /* ── Who is under the pointer, choosing and aiming ── */
    async function pointer() {
      const units = await engine(`e.field.units.map(u => ({ id: u.id, name: document.documentElement.lang === 'en' && u.card.name.en || u.card.name.pt || u.card.name, side: u.side, act: u.act }))`)
      const spots = []
      for (const unit of units) spots.push({ ...unit, ...(await run(`window.__nlCheck.spot('${unit.id}')`)) })
      const free = spots.filter(s => s.free), covered = spots.filter(s => !s.free)
      check('the field has its 28 units, no head and no number under a panel', units.length === 28 && !covered.length, covered.map(s => `${s.id} under .${s.under}`).join(', ') || `${free.length} of ${units.length}`)
      const aiming = () => engine(`({ aiming: e.field.aiming, chosen: e.field.units.find(u => u.selected)?.id ?? null, targets: e.field.units.filter(u => u.aim === 'target').map(u => u.id) })`)
      const mine = free.find(u => u.side === 'mine' && u.act === 'ready'), tired = free.find(u => u.side === 'mine' && u.act === 'attacked')
      if (!mine || !tired) throw new Error(`nobody of mine to act with: turn ${await engine('e.field.turn')}, ${units.filter(u => u.side === 'mine').map(u => u.act).join(' ')}`)
      const mouse = (type, at, more = {}) => cdp.send('Input.dispatchMouseEvent', { type, x: at.x, y: at.y, ...more })
      const finger = (type, at, time) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: at ? [{ x: at.x, y: at.y }] : [], ...(time ? { timestamp: time } : {}) })
      const again = async (id) => ({ ...(await run(`window.__nlCheck.spot('${id}')`)) }) // the raised one is a little higher
      if (!TOUCH) {
        let wrong = [], out = 0
        for (const unit of free) {
          await mouse('mouseMoved', unit)
          await sleep(40)
          const seen = await run(`({ over: window.__nlEngine.engine().over, told: window.__nlCheck.told(), inside: window.__nlCheck.inside() })`)
          if (seen.over !== unit.id || !seen.told) wrong.push(`${unit.id}: ${JSON.stringify(seen)}`)
          if (!seen.inside) out++
        }
        check('the mouse on each unit: that one stands out and is described', !wrong.length, wrong.slice(0, 3).join(' | ') || `${free.length} units`)
        check('and the description is whole on the screen', out === 0, out ? `${out} outside` : '')
        await mouse('mouseMoved', { x: 2, y: VIEW.height - 2 })
        await sleep(80)
        check('off the field, nobody stands out and nothing is told', await run('window.__nlEngine.engine().over === null && window.__nlCheck.told() === null'))
        const click = async (at) => { await mouse('mouseMoved', at); await mouse('mousePressed', at, { button: 'left', clickCount: 1 }); await mouse('mouseReleased', at, { button: 'left', clickCount: 1 }); await sleep(250) }
        await click(mine)
        const chosen = await aiming()
        check('a click on one of mine that may act chooses it and shows its targets', chosen.aiming === 'attack' && chosen.chosen === mine.id && chosen.targets.length > 0, `${chosen.targets.length} targets`)
        const target = await again(chosen.targets[0])
        await mouse('mouseMoved', target); await sleep(60)
        check('the mouse on a target is a sight', await engine(`e.canvas.style.cursor`) === 'crosshair', await engine('e.canvas.style.cursor'))
        await click(target)
        check('a click on a target reaches the match', (await aiming()).aiming === null)
        await mouse('mouseMoved', { x: 2, y: VIEW.height - 2 })
      } else {
        const other = free.find(u => u.side === 'theirs')
        await finger('touchStart', mine); await sleep(550)
        const held = await run('({ told: window.__nlCheck.told(), inside: window.__nlCheck.inside() })')
        check('a finger held on a unit describes it, whole on the screen', !!held.told && held.inside, JSON.stringify(held))
        await finger('touchEnd'); await sleep(250)
        check('lifting it takes the description away and chooses nobody', await run('window.__nlCheck.told() === null') && (await aiming()).aiming === null)
        // 60 ms by the clock of the events, however long a busy machine takes to send them
        const tap = async (at) => { const from = Date.now() / 1000; await finger('touchStart', at, from); await sleep(40); await finger('touchEnd', null, from + 0.06); await sleep(350) }
        await tap(mine)
        const chosen = await aiming()
        check('a tap on one of mine that may act chooses it and shows its targets', chosen.aiming === 'attack' && chosen.chosen === mine.id && chosen.targets.length > 0, `${chosen.targets.length} targets`)
        await tap(await again(chosen.targets[0]))
        check('a tap on a target reaches the match', (await aiming()).aiming === null)
        for (const [who, unit] of [['the rival', other], ['mine that has struck', tired]]) {
          await tap(unit)
          check(`a tap on one of ${who}, which does nothing, describes it`, !!(await run('window.__nlCheck.told()')))
          await sleep(3000)
          check('and for a while only', await run('window.__nlCheck.told() === null'))
        }
      }
    }

    async function life() {
      /* ── Levels, reduced motion and a page out of sight ── */
      const full = await diagnostics()
      const plates = await engine('e.tags.length')
      const drawn = async (ms) => { const from = (await diagnostics()).frames; await sleep(ms); return (await diagnostics()).frames - from }
      for (const [name, level] of [['baixo', 'low'], ['médio', 'medium'], ['alto', 'high']]) {
        await run(`window.__nlCheck.press('${name}')`)
        await until(async () => (await diagnostics()).level === level, 5000, `the level ${level}`).catch(() => null)
        await sleep(700)
        const d = await diagnostics()
        check(`${level}: everybody and every number stays`, d.level === level && d.figures === full.figures && await engine('e.tags.length') === plates, `${d.calls} calls, ${Math.round(d.triangles / 1000)}k triangles, ${d.canvas}${d.asleep ? ', asleep' : ''}`)
        if (level === 'low') { const n = await drawn(1000); check('and at rest it draws only the breath of the heroes', n > 0 && n <= 15, `${n} frames in 1 s`) }
      }
      const media = (value) => cdp.send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-reduced-motion', value }] })
      await media('reduce'); await sleep(500)
      check('reduced motion, asked for with the scene open: nothing moves', await engine('e.calm && e.still') && await drawn(700) === 0)
      await media('no-preference'); await sleep(300)
      check('and without it the hall lives again', await drawn(700) > 3)
      await run('window.__nlCheck.hide(true)')
      check('out of sight it draws nothing', await drawn(700) === 0)
      await run(`window.__nlCheck.press('imune, escudo e gelo')`); await sleep(400)
      check('and what happens meanwhile waits', await engine('!e.field.units.some(u => u.frozen)'))
      await run('window.__nlCheck.hide(false)'); await sleep(700)
      check('back in sight it shows the match as it is now', await engine('e.field.units.some(u => u.frozen)') && await drawn(700) > 3)
      await run(`window.__nlCheck.press('imune, escudo e gelo')`); await sleep(500)

      /* ── A context that is lost and comes back ── */
      const before = await run('window.__nlCheck.look()')
      await engine(`(window.__nlLose = e.renderer.getContext().getExtension('WEBGL_lose_context')).loseContext()`)
      await until(() => engine('e.lost'), 3000, 'the loss')
      await sleep(300)
      await run('window.__nlLose.restoreContext()')
      await until(() => engine('!e.lost'), 3000, 'the context to come back').catch(() => null)
      await sleep(900)
      const back = await run('window.__nlCheck.look()')
      check('a lost context comes back with the same picture', await engine('!e.lost') && alike(before, back) <= 12, `the most any part changed: ${alike(before, back)} of 255`)

      /* ── Closed and opened again and again ── */
      const spent = async () => {
        // Collected until nothing more goes: on a busy machine what was closed takes its time to be let go
        let m = null
        for (let i = 0, calm = 0; i < 14 && calm < 4; i++) {
          await cdp.send('HeapProfiler.collectGarbage')
          await sleep(200)
          const now = Object.fromEntries((await cdp.send('Performance.getMetrics')).metrics.map(x => [x.name, x.value]))
          calm = m && now.Nodes >= m.Nodes ? calm + 1 : 0
          if (!calm) m = now
        }
        return { heap: m.JSHeapUsedSize / 1048576, listeners: m.JSEventListeners, nodes: m.Nodes, contexts: await run('window.__nlContexts.filter(r => r.deref() && !r.deref().isContextLost()).length') }
      }
      const rounds = []
      await run(`window.__nlCheck.press('baixo')`) // the same objects, with less to paint
      for (let i = 0; i < ROUNDS; i++) {
        await run(`window.__nlCheck.press('campo de hoje')`)
        await until(() => run(`!document.querySelector('.battlefield') && !window.__nlEngine.ready`), 5000, 'the engine to leave')
        if (i === 0) check('the field of the cards is back in its place', await run(`getComputedStyle(document.querySelector('.card.card-field')).visibility === 'visible'`))
        await sleep(250)
        rounds.push(await spent())
        await run(`window.__nlCheck.press('engine')`)
        await ready('the engine again')
      }
      const text = (key) => rounds.map(r => (key === 'heap' ? r[key].toFixed(1) : r[key])).join(', ')
      const same = (key, slack = 0) => { const late = rounds.slice(2).map(r => r[key]); return Math.max(...late) - Math.min(...late) <= slack }
      // The page under it comes and goes by a few nodes: what would tell a leak is the least there is going up (the first time is apart)
      const least = (some) => Math.min(...some.map(r => r.nodes))
      check('closed again and again, no WebGL context is left', same('contexts'), text('contexts'))
      check('nor a listener', same('listeners', 2), text('listeners'))
      check('nor a node', least(rounds.slice(3)) - least(rounds.slice(1, 3)) <= 4, text('nodes'))
      const grew = (rounds.at(-1).heap - rounds[2].heap) / (rounds.length - 3)
      check('nor memory', grew <= HEAP_PER_ROUND, `${text('heap')} MB: ${grew.toFixed(2)} a round`)

      /* ── And lost for good ── */
      await run(HELP)
      for (let i = 0; i < 3 && await run('window.__nlEngine.ready'); i++) {
        await engine(`(window.__nlLose = e.renderer.getContext().getExtension('WEBGL_lose_context')).loseContext()`)
        await sleep(250)
        if (!await run('window.__nlEngine.ready')) break
        await run('window.__nlLose.restoreContext()')
        await sleep(700)
      }
      await sleep(500)
      check('lost for the third time, the field of the cards takes its place', await run(`!window.__nlEngine.ready && !document.querySelector('.battlefield') && getComputedStyle(document.querySelector('.card.card-field')).visibility === 'visible'`), await run(`[...document.querySelectorAll('[data-nl-shot-hide] span')].map(s => s.textContent).join(' ')`))
    }
  } finally { harness.cleanup() }
}

main().then(() => { console.log(failed ? `${failed} failed` : 'all of them passed'); setTimeout(() => process.exit(failed ? 1 : 0), 300) }, (error) => { console.error(error); setTimeout(() => process.exit(1), 300) })
