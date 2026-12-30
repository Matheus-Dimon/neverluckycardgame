// The three heroes of the main menu (src/menu/MenuHeroes.jsx and src/engine/menuStage.js): the menu never waits for them, and leaving it frees
// the graphics card. In Node, with a page and a renderer that only take notes; the figures are the real ones.
import assert from 'node:assert/strict'
import test from 'node:test'
import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { load } from './bundle.mjs'

/* ── A page that takes notes ── */
const ears = () => {
  const list = []
  return {
    list,
    addEventListener(name, what) { list.push([name, what]) },
    removeEventListener(name, what) { const i = list.findIndex(([n, w]) => n === name && w === what); if (i >= 0) list.splice(i, 1) },
    say(name) { for (const [n, what] of [...list]) if (n === name) what({ preventDefault() {} }) },
  }
}
const asked = [] // what each canvas made was asked for
const brush = () => new Proxy({}, {
  get: (own, name) => own[name] ?? (/^create/.test(String(name)) ? () => ({ addColorStop() {} }) : () => {}),
  set: (own, name, value) => { own[name] = value; return true },
})
const page = Object.assign(ears(), { hidden: false, createElement: (name) => ({ width: 0, height: 0, getContext: (kind) => { asked.push(kind); return name === 'canvas' && kind === '2d' ? brush() : null } }) })
globalThis.window = Object.assign(globalThis.window || {}, { devicePixelRatio: 1, matchMedia: () => ({ matches: false }), dispatchEvent() {} })
globalThis.document = page
globalThis.Image ||= class { decode() { return Promise.resolve() } }
let queue = [], ids = 0, now = 1000
globalThis.requestAnimationFrame = (what) => { queue.push([++ids, what]); return ids }
globalThis.cancelAnimationFrame = (id) => { queue = queue.filter(([own]) => own !== id) }
/** So many frames of the page, that many ms apart. */
const frames = (n = 1, ms = 34) => { for (let i = 0; i < n; i++) { now += ms; const due = queue; queue = []; for (const [, what] of due) what(now) } }
const sleep = (ms) => new Promise(done => setTimeout(done, ms))
const until = async (fn, what) => { for (let i = 0; i < 400; i++) { if (fn()) return; await sleep(10) } assert.fail(`never: ${what}`) }

const { MenuStage, CAST, MenuHeroes, hologramSettings } = await load(`
export { MenuStage, CAST } from './engine/menuStage.js'
export { default as MenuHeroes } from './menu/MenuHeroes.jsx'
export { hologramSettings } from './holograms/index.js'
`)

/** A stage on a renderer that writes down, in order, what is asked of it. busy: how many times, for each thing, the graphics card says it has not finished. */
function made({ busy = 0, ...more } = {}) {
  const notes = [], told = [], canvas = Object.assign(ears(), { width: 0, height: 0 })
  const gl = {
    SYNC_GPU_COMMANDS_COMPLETE: 1, SYNC_STATUS: 2, SIGNALED: 3,
    fenceSync() { notes.push('fence'); return { left: busy } }, flush() {}, deleteSync() {}, getSyncParameter(mark) { notes.push('look'); return mark.left-- > 0 ? 0 : 3 },
  }
  const programs = [1, 2, 3].map(n => ({ getUniforms() { notes.push(`ask ${n}`) }, getAttributes() {} }))
  const renderer = {
    info: { programs: [] }, getContext: () => gl, setPixelRatio() {}, setSize() {}, setClearColor() {},
    async compileAsync(part, camera, scene) { notes.push('compile'); this.scene = scene; this.info.programs = programs.slice(0, this.info.programs.length + 1) },
    render(scene) { let seen = 0; scene.traverse(part => { if (part.material && part.visible) seen++ }); this.seen = seen; notes.push('draw') },
    dispose() { notes.push('dispose') }, forceContextLoss() { notes.push('free') },
  }
  const stage = new MenuStage({ canvas, renderer, onReady: () => { told.push('ready'); notes.push('ready') }, onFail: (why) => told.push(why), ...more })
  stage.setView(735, 600)
  return { stage, renderer, notes, told, canvas }
}
const joints = (mini) => [...mini.poise.l, ...mini.poise.r, mini.poise.bend, mini.poise.twist]

test('the first picture of the menu asks nothing of the graphics card, not even whether it is there', () => {
  asked.length = 0
  const html = renderToStaticMarkup(createElement(MenuHeroes, { label: 'Heroes' }))
  for (const { portrait } of CAST) assert.ok(html.includes(`holo/hero-${portrait}.webp`), portrait)
  assert.doesNotMatch(html, /is-sculpted/)
  assert.deepEqual(asked, [])
  assert.equal(hologramSettings.on, false) // (asked now, it is)
  assert.ok(asked.includes('webgl2'))
})

test('the graphics card is given one new thing at a time, and is never asked a question while it works', async () => {
  const { stage, notes, told, renderer } = made({ busy: 1 })
  await until(() => stage.raised, 'raised')
  const attributes = new Set(), parts = []
  renderer.scene.traverse(part => { if (part.material) parts.push(part); Object.values(part.geometry?.attributes || {}).forEach(attribute => attributes.add(attribute)) })
  assert.ok(attributes.size > 12 && parts.length >= 12)
  for (const { array, normalized } of attributes) assert.ok(array instanceof Float32Array || normalized, 'numbers it has to make the shader again for, at the first draw')
  // Every shader is ready, and has said what it takes, before the first draw; and each draw is over before the next, which adds one thing
  const first = notes.indexOf('draw')
  assert.deepEqual(notes.slice(0, first).filter(note => note !== 'compile'), ['ask 1', 'ask 2', 'ask 3'])
  assert.deepEqual(notes.slice(first), parts.flatMap(() => ['draw', 'fence', 'look', 'look']))
  assert.equal(renderer.seen, parts.length)
  assert.deepEqual(told, [])
  // Shown only when it has been made; until then nothing more is drawn
  const before = notes.length
  frames(8)
  const drawn = notes.length
  assert.ok(notes.slice(before, -1).every(note => note === 'draw') && notes.at(-1) === 'fence' && drawn > before + 2)
  frames(8)
  await until(() => told.length, 'ready')
  assert.deepEqual(notes.slice(drawn), ['look', 'look', 'ready'])
  frames(3)
  assert.equal(notes.at(-1), 'draw', 'they do not move')
  stage.dispose()
})

test('the first picture is always the same, whatever the pace, with each hero at another moment of their loop', async () => {
  const seen = []
  for (const pace of [17, 90]) {
    const { stage, told } = made()
    await until(() => stage.raised, 'raised')
    frames(9, pace)
    await until(() => told.length, 'ready')
    seen.push(JSON.stringify([stage.time, ...stage.minis.map(joints)]))
    const before = stage.minis.map(joints)
    frames(120, 34) // (the warrior holds his guard for two seconds)
    stage.minis.forEach((mini, n) => assert.notDeepEqual(joints(mini), before[n], `${mini.one.portrait} stands still`))
    assert.equal(new Set(CAST.map(({ from }) => from)).size, 3)
    stage.dispose()
  }
  assert.equal(seen[0], seen[1])
})

test('with reduced motion, and on a device that struggles, one picture is drawn and no more', async () => {
  for (const more of [{ calm: true }, { level: 2 }]) {
    const { stage, notes, told } = made(more)
    await until(() => stage.raised, 'raised')
    frames(9)
    await until(() => told.length, 'ready')
    frames(9)
    const drawn = notes.filter(note => note === 'draw').length
    frames(40)
    assert.equal(notes.filter(note => note === 'draw').length, drawn)
    assert.equal(queue.length, 0)
    stage.dispose()
  }
})

test('leaving the menu frees the graphics card at once, however far they had come, and nothing goes on behind', async () => {
  for (const wait of [0, 5, 60, 300, 'raised', 'fence', 'ready']) {
    const { stage, notes, told, canvas } = made()
    if (typeof wait === 'number') await sleep(wait)
    else {
      await until(() => stage.raised, 'raised')
      if (wait !== 'raised') frames(8)
      if (wait === 'ready') await until(() => told.length, 'ready')
    }
    stage.dispose()
    assert.deepEqual(notes.slice(-2), ['dispose', 'free'], String(wait))
    const after = notes.length, heard = told.length
    await sleep(120)
    frames(5)
    assert.equal(notes.length, after, `${wait}: it goes on with ${notes.slice(after)}`)
    assert.equal(told.length, heard)
    assert.equal(queue.length, 0)
    assert.equal(canvas.list.length + page.list.length, 0, 'it goes on listening')
  }
})

test('a context that is lost gives the place back to the pictures, once', async () => {
  const { stage, notes, told, canvas } = made()
  await until(() => stage.raised, 'raised')
  frames(8)
  await until(() => told.length, 'ready')
  const { warn } = console
  console.warn = () => {}
  try { canvas.say('webglcontextlost'); canvas.say('webglcontextlost') } finally { console.warn = warn }
  assert.equal(told.length, 2)
  assert.match(told[1], /context/)
  assert.deepEqual(notes.slice(-2), ['dispose', 'free'])
})
