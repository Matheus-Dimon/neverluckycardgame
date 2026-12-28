/*
 * Captures the battlefield, always the same scene at the same instant (clock.mjs), for the pictures
 * of docs/arte/baseline/engine. It uses the headless browser of the measurement (../perf/browser.mjs).
 *
 *   npm run build && node scripts/arte/shoot.mjs antes              # the board as the game draws it
 *   npm run studio && node scripts/arte/shoot.mjs engine            # the engine's proof scene (?studio&engine)
 *   node scripts/arte/shoot.mjs compare                             # antes | engine, side by side
 *
 * Options after the mode: desktop, phone (both by default) or a size (1920x1080), --out=<dir>, and
 * --dist=<dir> for another build than the last one (the one from before a change, kept aside).
 * Both are asked for their best quality (q=0), so that a busy machine does not lower one of them.
 * Full screens are JPEG; the crops of a card or a figure are PNG, both at 1× of what the player sees.
 * Of the engine there are the field at rest, the states a unit can be in, somebody choosing a target and,
 * on the desktop, a sheet of every board.
 */
import { mkdirSync, readFileSync, writeFileSync, existsSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { fillBoard, session, sleep, until, viewOf } from '../perf/browser.mjs'
import { CLOCK } from './clock.mjs'

const root = fileURLToPath(new URL('../..', import.meta.url))
const [mode = 'antes', ...rest] = process.argv.slice(2)
const OUT = resolve(root, rest.find(a => a.startsWith('--out='))?.slice(6) || '../docs/arte/baseline/engine')
const DIST = rest.find(a => a.startsWith('--dist='))?.slice(7) || (mode === 'engine' ? 'dist-studio' : 'dist')
const profiles = rest.filter(a => !a.startsWith('--'))
const PROFILES = profiles.length ? profiles : ['desktop', 'phone']
const PORT = 4179, DEBUG = 9334
mkdirSync(OUT, { recursive: true })

const save = (name, base64) => { writeFileSync(join(OUT, name), Buffer.from(base64, 'base64')); console.log(`  ${name}`) }

/** A picture at CSS-pixel size (1×) of the whole screen, or of a box on it. */
async function picture(cdp, view, name, box = null) {
  const clip = box || { x: 0, y: 0, width: view.width, height: view.height }
  const png = name.endsWith('.png')
  const { data } = await cdp.send('Page.captureScreenshot', {
    format: png ? 'png' : 'jpeg', ...(png ? {} : { quality: 92 }),
    clip: { ...clip, scale: 1 / view.deviceScaleFactor },
  })
  save(name, data)
}

/** The box of a card with the figure that stands on it (it reaches above the card). */
const boxOfCard = (cdp, selector, index) => cdp.evaluate(`(() => {
  const el = document.querySelectorAll('${selector}')[${index}]
  if (!el) return null
  const r = el.getBoundingClientRect(), side = Math.max(r.width * 0.2, 12), up = Math.max(r.height * 0.42, 42), down = r.height * 0.14
  return { x: Math.max(0, r.left - side), y: Math.max(0, r.top - up), width: r.width + side * 2, height: r.height + up + down }
})()`)

async function open(harness, view, url) {
  const cdp = await harness.launch(view)
  await cdp.send('Page.addScriptToEvaluateOnNewDocument', { source: CLOCK })
  await cdp.send('Page.navigate', { url: `http://localhost:${PORT}/${url}` })
  return cdp
}

/** Waits (in real time) until every picture on the page is decoded. */
const picturesIn = (cdp) => cdp.evaluate('Promise.all([...document.images].map(i => i.decode().catch(() => {}))).then(() => true)')

/* ── The board of the game, as it is ── */
async function antes(cdp, view, profile) {
  await fillBoard(cdp)
  // A card under a panel has no figure (the stage does not draw over panels): waited for, not demanded
  const standing = '[...document.querySelectorAll(".card.card-field")].filter(el => !window.__nlPerf.isShown(el.dataset.cardId)).length'
  await until(() => cdp.evaluate(`${standing} === 0`), 45000, 'every figure').catch(async () => console.log(`  cards without a figure: ${await cdp.evaluate(standing)} (under a panel)`))
  await sleep(4000) // the arrivals play out
  await picturesIn(cdp)
  await cdp.evaluate('window.__clock.freeze()')
  await cdp.evaluate('window.__clock.step(600)')
  await picture(cdp, view, `antes-${profile}-repouso.jpg`)
  const mine = await boxOfCard(cdp, '.board-bottom .lane-melee .card.card-field', 3)
  if (mine) await picture(cdp, view, `antes-${profile}-carta.png`, mine)

  // A melee blow: the middle unit of my front row against the enemy's (the rules may ask for a taunt)
  const hit = await cdp.evaluate(`(async () => {
    const mine = () => document.querySelectorAll('.board-bottom .lane-melee .card.card-field')
    const theirs = () => [...document.querySelectorAll('.board-top .lane-melee .card.card-field')]
    const order = [3, 0, 1, 2, 4, 5, 6]
    for (const i of order) {
      mine()[3].click(); await window.__clock.step(120); await window.__clock.wait(60)
      theirs()[i]?.click(); await window.__clock.wait(120)
      if (window.__nlPerf.state().animation?.active) return { target: i, cue: window.__nlPerf.choreo().last }
    }
    return null
  })()`)
  if (!hit) throw new Error('No blow was accepted')
  const impact = /-holo$/.test(hit.cue) ? 720 : 300
  await cdp.evaluate(`window.__clock.step(${impact + 60})`)
  await picture(cdp, view, `antes-${profile}-ataque.jpg`)
  console.log(`  (${hit.cue}, ${impact + 60} ms after the click on target ${hit.target})`)
}

/* ── The engine's proof scene, in the studio ── */
const HOUR = 600000 // where clock.mjs stops
let hour = HOUR

/** Changes the scene, waits until it is on screen (shown: a condition on the engine, e) and goes on to the next fixed hour. */
async function scene(cdp, what, shown) {
  await cdp.evaluate(`window.__nlEngine.set(${JSON.stringify(what)})`)
  await until(async () => {
    await cdp.evaluate('window.__clock.step(100, 50)')
    return cdp.evaluate(`(() => { const e = window.__nlEngine.engine(); return !e.busy && !e.wanted && !!(${shown}) })()`)
  }, 40000, `the scene ${JSON.stringify(what)}`)
  hour += 20000
  await cdp.evaluate(`window.__clock.step(${hour} - window.__clock.now, 250)`)
  await cdp.evaluate('window.__clock.step(100)')
}

/** Several captures (JPEG, base64) on one sheet, two a line, at half size, each with its name. */
async function sheet(cdp, view, name, shots) {
  const { frameTree } = await cdp.send('Page.getFrameTree')
  const html = `<!doctype html><body style="margin:0;background:#0b0908;color:#e8dcc4;font:600 14px/2 sans-serif">
    <div style="display:grid;grid-template-columns:repeat(2,${view.width / 2}px);gap:10px;padding:8px;width:max-content">${shots.map(({ title, data }) => `
      <figure style="margin:0"><figcaption>${title}</figcaption><img width="${view.width / 2}" src="data:image/jpeg;base64,${data}"></figure>`).join('')}
    </div></body>`
  await cdp.send('Page.setDocumentContent', { frameId: frameTree.frame.id, html })
  await cdp.evaluate('Promise.all([...document.images].map(i => i.decode())).then(() => true)')
  const size = await cdp.evaluate('(({ width, height }) => ({ width: Math.ceil(width), height: Math.ceil(height) }))(document.body.firstElementChild.getBoundingClientRect())')
  const { data } = await cdp.send('Page.captureScreenshot', { format: 'jpeg', quality: 90, captureBeyondViewport: true, clip: { x: 0, y: 0, ...size, scale: 1 } })
  save(name, data)
}

async function engine(cdp, view, profile) {
  await until(() => cdp.evaluate('window.__nlEngine?.ready === true'), 240000, 'the engine proof scene').catch(async (error) => {
    const doing = await cdp.evaluate(`JSON.stringify({ board: !!document.querySelector('.board-root .field-row'), cards: document.querySelectorAll('.card.card-field').length, canvas: !!document.querySelector('.battlefield canvas'), engine: window.__nlEngine?.diagnostics(), said: document.querySelector('[data-nl-shot-hide]')?.innerText })`).catch(e => e.message)
    console.log(`  the page: ${doing}; its errors: ${cdp.errors.slice(0, 5).join(' | ') || 'none'}`)
    throw error
  })
  await sleep(1500)
  await picturesIn(cdp)
  await cdp.evaluate('window.__clock.freeze()')
  await cdp.evaluate('window.__clock.step(600)')
  await cdp.evaluate(`document.querySelectorAll('[data-nl-shot-hide]').forEach(el => { el.style.display = 'none' })`)
  await cdp.evaluate('window.__clock.step(100)')
  hour = HOUR
  await picture(cdp, view, `engine-${profile}-repouso.jpg`)
  const box = await cdp.evaluate(`window.__nlEngine.boxOf('mine', 'melee', 3)`)
  if (box) await picture(cdp, view, `engine-${profile}-carta.png`, box)
  const info = await cdp.evaluate('window.__nlEngine.diagnostics()')
  console.log(`  ${JSON.stringify(info)}`)
  // The same field with some units that have struck, one that has just come, others guarded or frozen
  await scene(cdp, { spent: true, states: true }, 'e.field.units.some(u => u.frozen)')
  await picture(cdp, view, `engine-${profile}-estados.jpg`)
  await scene(cdp, { aim: 'attack' }, "e.field.aiming === 'attack'")
  await picture(cdp, view, `engine-${profile}-mira.jpg`)
  if (view.mobile || profile !== 'desktop') return
  const boards = await cdp.evaluate('window.__nlEngine.boards'), named = (id) => id.replace('board_', '').replace(/_/g, ' '), shots = []
  await scene(cdp, { spent: false, states: false, aim: '' }, '!e.field.aiming && !e.field.units.some(u => u.frozen)')
  for (let i = 0; i < boards.length; i += 2) {
    const mine = boards[i], theirs = boards[i + 1] || boards[0]
    await scene(cdp, { boards: { mine, theirs } }, `e.worn === '${mine}|${theirs}'`)
    const { data } = await cdp.send('Page.captureScreenshot', { format: 'jpeg', quality: 92 })
    shots.push({ title: `${named(theirs)} (rival, em cima) · ${named(mine)} (meu, embaixo)`, data })
  }
  await sheet(cdp, view, `engine-${profile}-tabuleiros.jpg`, shots)
}

/* ── Both side by side, for the owner to judge at 1× ── */
async function compare(cdp) {
  const pairs = []
  for (const profile of PROFILES) for (const what of ['repouso', 'carta']) {
    const ext = what === 'carta' ? 'png' : 'jpg'
    const a = join(OUT, `antes-${profile}-${what}.${ext}`), b = join(OUT, `engine-${profile}-${what}.${ext}`)
    if (existsSync(a) && existsSync(b)) pairs.push({ profile, what, ext, a, b })
  }
  if (!pairs.length) throw new Error('Nothing to compare: capture antes and engine first')
  const src = (file, ext) => `data:image/${ext === 'jpg' ? 'jpeg' : 'png'};base64,${readFileSync(file).toString('base64')}`
  for (const { profile, what, ext, a, b } of pairs) {
    const html = `<!doctype html><body style="margin:0;background:#0b0908;color:#e8dcc4;font:600 14px/2 sans-serif">
      <div style="display:flex;gap:16px;padding:8px;width:max-content">
        <figure style="margin:0"><figcaption>Antes (jogo de hoje)</figcaption><img src="${src(a, ext)}"></figure>
        <figure style="margin:0"><figcaption>Depois (cena de prova da engine)</figcaption><img src="${src(b, ext)}"></figure>
      </div></body>`
    const tree = await cdp.send('Page.getFrameTree')
    await cdp.send('Page.setDocumentContent', { frameId: tree.frameTree.frame.id, html })
    await cdp.evaluate('Promise.all([...document.images].map(i => i.decode())).then(() => true)')
    const size = await cdp.evaluate('({ width: Math.ceil(document.body.firstElementChild.getBoundingClientRect().width), height: Math.ceil(document.body.firstElementChild.getBoundingClientRect().height) })')
    const { data } = await cdp.send('Page.captureScreenshot', { format: ext === 'png' ? 'png' : 'jpeg', ...(ext === 'png' ? {} : { quality: 90 }), captureBeyondViewport: true, clip: { x: 0, y: 0, ...size, scale: 1 } })
    save(`comparacao-${profile}-${what}.${ext}`, data)
  }
}

async function main() {
  const harness = session({ port: PORT, debug: DEBUG, prefix: 'nl-shoot-' })
  try {
    if (mode === 'compare') {
      const cdp = await harness.launch(viewOf('desktop'))
      await compare(cdp)
      await cdp.send('Browser.close').catch(() => {})
      return
    }
    if (mode !== 'antes' && mode !== 'engine') throw new Error('Mode: antes, engine or compare')
    await harness.preview(root, DIST)
    for (const profile of PROFILES) {
      const view = viewOf(profile)
      console.log(`${mode} ${profile}`)
      const cdp = await open(harness, view, mode === 'engine' ? '?studio&engine&q=0' : '?perf&engine=0&q=0')
      await (mode === 'engine' ? engine : antes)(cdp, view, profile)
      if (cdp.errors.length) console.log(`  page errors: ${cdp.errors.length}: ${[...new Set(cdp.errors)].slice(0, 5).join(' | ')}`)
      await cdp.send('Browser.close').catch(() => {})
      cdp.close()
    }
  } finally {
    harness.cleanup()
  }
}

main().then(() => setTimeout(() => process.exit(0), 300), (error) => { console.error(error); setTimeout(() => process.exit(1), 300) })
