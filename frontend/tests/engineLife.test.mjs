// The life of the battlefield engine (src/engine): it draws only what is asked last, only when somebody sees it and
// something changes; it survives a lost context, gives up once when it must, and leaves nothing behind. In Node, with
// a page and a renderer that only take notes; the figures are the real ones.
import assert from 'node:assert/strict'
import test from 'node:test'
import { load } from './bundle.mjs'

/** The very same thing. Never assert.equal on what the engine is made of: to say what differs, it writes the whole scene down, in gigabytes. */
const same = (one, other, said = 'not the same one') => assert.ok(one === other, said)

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
const brush = () => new Proxy({}, {
  get: (own, name) => own[name] ?? (name === 'measureText' ? () => ({ actualBoundingBoxAscent: 8, actualBoundingBoxDescent: 0 }) : /^create/.test(String(name)) ? () => ({ addColorStop() {} }) : () => {}),
  set: (own, name, value) => { own[name] = value; return true },
})
const page = Object.assign(ears(), { hidden: false, querySelector: () => null, querySelectorAll: () => [], createElement: () => ({ width: 0, height: 0, getContext: brush }) })
globalThis.window = Object.assign(globalThis.window || {}, { devicePixelRatio: 1, innerWidth: 1366, innerHeight: 768, dispatchEvent() {} })
globalThis.document = page
globalThis.Path2D ||= class {}
globalThis.Event ||= class {}
let queue = [], ids = 0, now = 1000
globalThis.requestAnimationFrame = (what) => { queue.push([++ids, what]); return ids }
globalThis.cancelAnimationFrame = (id) => { queue = queue.filter(([own]) => own !== id) }
/** So many frames of the page, 16 ms apart. */
const frames = (n = 1, ms = 16) => { for (let i = 0; i < n; i++) { now += ms; const due = queue; queue = []; for (const [, what] of due) what(now) } }

const { Engine, Pace, quality, fieldOf, layout: L } = await load(`
export { Engine } from './engine/index.js'
export { Pace } from './engine/pace.js'
export { quality } from './utils/quality.js'
export { fieldOf } from './engine/field.js'
export * as layout from './engine/layout.js'
`)

const VIEW = { width: 1185, height: 565, area: { x: 258, y: 13, width: 808, height: 544 } }
const unit = (id, more = {}) => ({ id, attack: 3, defense: 4, effects: [], canAttack: true, hasAttacked: false, turnPlayed: 1, ...more })
const match = (mine, theirs = [], more = {}) => ({
  turn: 1, turnCount: 5, player1: { hp: 30, hand: [], field: { melee: mine, ranged: [] } }, player2: { hp: 30, hand: [], field: { melee: theirs, ranged: [] } }, ...more,
})
const A = unit('p1_001_a'), B = unit('p1_004_b'), C = unit('p2_001_c'), D = unit('p2_010_d')

function made(more = {}) {
  const canvas = Object.assign(ears(), { width: 0, height: 0, getBoundingClientRect: () => ({ left: 0, top: 0 }) })
  const renderer = {
    info: { render: { calls: 0, triangles: 0 }, memory: { geometries: 0, textures: 0 }, programs: [], reset() {} }, debug: {}, capabilities: { getMaxAnisotropy: () => 4 }, drawn: 0,
    render(scene) { if (scene === engine?.scene) this.drawn++; if (this.breaks) throw new Error('no more') }, setPixelRatio(r) { this.ratio = r }, getPixelRatio() { return this.ratio },
    setSize() {}, setClearColor() {}, getRenderTarget: () => null, setRenderTarget() {}, dispose() { this.disposed = true }, forceContextLoss() { this.freed = true },
  }
  const said = []
  let engine = null
  engine = new Engine({ canvas, view: VIEW, onFail: (why) => said.push(why), parts: { renderer: () => renderer, texture: async () => null }, ...more })
  return { engine, renderer, canvas, said }
}
/** With a field on screen and its first frames drawn. */
async function playing(state = match([A, B], [C]), more) {
  page.hidden = false
  queue = []
  quality.floor = 0
  quality.forced = null
  const all = made(more)
  await all.engine.setField(fieldOf(state))
  frames(3)
  return all
}
const shown = (engine) => engine.field.units.map(u => u.id)

/* ── Before the match ── */
test('made ahead of the match, it rehearses with nobody seen, and takes the match as if it had been made for it', async () => {
  page.hidden = false
  queue = []
  const { engine, renderer, said } = made()
  await engine.rehearse(fieldOf(match([unit('p1_001_ahead')], [unit('p2_001_ahead')])))
  assert.ok(engine.arena && renderer.drawn > 0, 'nothing was got ready')
  assert.equal(engine.minis.size, 0)
  const view = { width: 800, height: 400, area: { x: 100, y: 10, width: 600, height: 380 } }, failed = []
  engine.adopt({ view, calm: false, onFail: (why) => failed.push(why) })
  await engine.setField(fieldOf(match([A, B], [C])))
  frames(3)
  assert.deepEqual(shown(engine).sort(), [A.id, B.id, C.id].sort())
  assert.equal(engine.view.width, 800)
  assert.equal(engine.cast, null, 'who rehearsed is still about')
  assert.deepEqual([...said, ...failed], [])
  engine.dispose()
})

test('framed again, the old hall goes only once the new one has been drawn: no shader is compiled twice', async () => {
  const { engine } = await playing(), old = engine.arena
  let gone = 0
  const dispose = old.dispose
  old.dispose = function () { gone++; return dispose.call(this) }
  engine.setView({ ...VIEW, height: 600 })
  assert.ok(engine.arena !== old && !old.group.parent)
  assert.equal(gone, 0)
  frames(3)
  assert.equal(gone, 1)
  engine.dispose()
})

/* ── The field ── */
test('the field comes on screen, and with the same figures the next one is there at once', async () => {
  const { engine, renderer } = await playing()
  assert.deepEqual(shown(engine), ['p1_001_a', 'p1_004_b', 'p2_001_c'])
  assert.equal(engine.minis.size, 5, 'three units and two heroes')
  assert.ok(renderer.drawn >= 1)
  const next = fieldOf(match([{ ...A, defense: 1, canAttack: false, hasAttacked: true }, B], [C]))
  engine.setField(next) // not waited for
  same(engine.field, next)
  assert.equal(engine.minis.get('p1_001_a').unit.life, 1)
  engine.dispose()
})

test('of many fields in a row only the last one is shown, and nobody of the others stays', async () => {
  const { engine } = await playing(match([A]))
  const last = fieldOf(match([B], [D]))
  await Promise.all([engine.setField(fieldOf(match([A, unit('p1_006_x')]))), engine.setField(fieldOf(match([unit('p1_005_y')]))), engine.setField(last)])
  same(engine.field, last)
  assert.deepEqual([...engine.minis.keys()].sort(), ['hero:player1', 'hero:player2', 'p1_004_b', 'p2_010_d'])
  assert.equal(engine.made.size, 0)
  assert.equal(engine.army.children.length, 4)
  // Two in the same moment, with everybody there
  const one = fieldOf(match([{ ...B, attack: 9 }], [D])), two = fieldOf(match([{ ...B, attack: 1 }], [D]))
  engine.setField(one)
  await engine.setField(two)
  same(engine.field, two)
  engine.dispose()
})

test('the field before shown again while someone new is being made takes nobody from the next one', async () => {
  // (who finishes dying does that: it was how a unit played right after a blow took the engine down)
  const { engine, said } = await playing(match([A, B], [C]))
  const next = fieldOf(match([B, D], [C])), coming = engine.setField(next)
  assert.ok(engine.made.has('p2_010_d'), 'it is being made')
  engine.show(engine.asked)
  await coming
  same(engine.field, next)
  assert.deepEqual([...engine.minis.keys()].sort(), ['hero:player1', 'hero:player2', 'p1_004_b', 'p2_001_c', 'p2_010_d'])
  assert.equal(engine.made.size, 0)
  // And one who comes back after the field that had lost them was shown again
  const lost = fieldOf(match([B], [C])), back = fieldOf(match([B, D, unit('p1_006_x')], [C])), again = engine.setField(back)
  engine.show(lost)
  await again
  same(engine.field, back)
  assert.ok(engine.minis.has('p2_010_d') && engine.minis.has('p1_006_x'))
  assert.equal(said.length, 0)
  engine.dispose()
})

test('a look that arrives late dresses who is already there', async () => {
  const { engine } = await playing()
  const before = engine.minis.get('p1_001_a')
  await engine.setField(fieldOf(match([A, B], [C]), { looks: { mine: { frame: 'frame_solar', skin: 'skin_guerreiro_solar' } } }))
  assert.ok(engine.minis.get('p1_001_a') !== before)
  assert.equal(engine.army.children.length, 5, 'the old one left the scene')
  assert.equal(engine.minis.get('p2_001_c').look.includes('solar'), false)
  engine.dispose()
})

test('units go to their new place, and with reduced motion they are there', async () => {
  const run = async (calm) => {
    const { engine } = await playing(match([A, B], [C]), { calm })
    const from = engine.minis.get('p1_004_b').now.x
    engine.setField(fieldOf(match([B], [C])))
    const to = L.slotOf(engine.arrangement, 'mine.melee', 0, 1).x
    frames(1)
    const first = engine.minis.get('p1_004_b').now.x
    frames(60)
    const end = engine.minis.get('p1_004_b').now.x
    engine.dispose()
    return { from, to, first, end }
  }
  const moving = await run(false), still = await run(true)
  assert.ok(moving.first < moving.from && moving.first > moving.to, `${moving.from} → ${moving.first} → ${moving.to}`)
  assert.equal(moving.end, moving.to)
  assert.equal(still.first, still.to)
})

/* ── Only when it is seen, and only when something changes ── */
test('hidden, it draws nothing, makes nobody and keeps only the last field; back in sight it shows it', async () => {
  const { engine, renderer } = await playing(match([A]))
  page.hidden = true
  page.say('visibilitychange')
  const drawn = renderer.drawn
  assert.equal(queue.length, 0, 'no frame is asked for')
  for (let i = 0; i < 40; i++) await engine.setField(fieldOf(match([unit(`p1_00${1 + (i % 8)}_h${i}`)], [C])))
  await engine.setField(fieldOf(match([B], [D])))
  frames(10)
  assert.equal(renderer.drawn, drawn)
  assert.deepEqual(shown(engine), ['p1_001_a'])
  assert.equal(engine.made.size, 0, 'no figure was made for whoever nobody saw')
  page.hidden = false
  page.say('visibilitychange')
  await engine.bringing
  frames(2)
  assert.deepEqual(shown(engine), ['p1_004_b', 'p2_010_d'])
  assert.ok(renderer.drawn > drawn)
  engine.dispose()
})

test('at rest it draws half of the frames; with nothing that moves it sleeps until something changes', async () => {
  const { engine, renderer } = await playing()
  frames(40)
  let from = renderer.drawn
  frames(60)
  assert.ok(renderer.drawn - from >= 25 && renderer.drawn - from <= 35, `${renderer.drawn - from} of 60`)
  engine.setCalm(true)
  frames(10)
  assert.equal(queue.length, 0, 'asleep')
  from = renderer.drawn
  engine.hover('p1_001_a')
  frames(20)
  assert.ok(renderer.drawn > from, 'the pointer wakes it')
  assert.equal(queue.length, 0, 'and it sleeps again')
  from = renderer.drawn
  engine.hover('p1_001_a')
  engine.mark(null)
  assert.equal(queue.length, 0, 'nothing new, nothing drawn')
  engine.dispose()
})

test('the level follows the device and the frames at once, and nobody leaves the field', async () => {
  const { engine, renderer } = await playing()
  const numbers = engine.plates.list.length, whole = engine.minis.size
  assert.equal(engine.diagnostics().level, 'high')
  quality.floor = 1 // what slow fights do (choreography/device.js)
  frames(2)
  assert.equal(engine.diagnostics().level, 'medium')
  // Frames of 60 ms: under 30 a second
  frames(80, 60)
  assert.equal(engine.diagnostics().level, 'low')
  assert.equal(quality.level, 2, 'the effects read the same level')
  assert.equal(renderer.ratio, 1)
  assert.deepEqual([engine.plates.list.length, engine.minis.size], [numbers, whole])
  assert.ok([...engine.minis.values()].every(m => m.root.parent && !m.shadow.visible))
  assert.ok(engine.arena.mists.every(m => !m.visible) && !engine.arena.air.visible)
  // Good frames bring it back, no further than what the device was judged at
  frames(1400)
  assert.equal(engine.diagnostics().level, 'medium')
  engine.dispose()
})

test('it goes up again only once: a level it falls to twice is where it stays', () => {
  quality.floor = 0
  quality.forced = null
  const pace = new Pace()
  let at = 1000
  const run = (ms, count) => { const seen = []; for (let i = 0; i < count; i++) { at += ms; const level = pace.frame(at, 2); if (level !== null) seen.push(level) } return seen }
  assert.deepEqual(run(50, 100), [1])
  assert.deepEqual(run(14, 1200), [0])
  assert.deepEqual(run(50, 100), [1])
  assert.deepEqual(run(14, 4000), [], 'no more going up and down')
  quality.forced = 2
  assert.equal(pace.frame(at + 14, 2), 2, 'a level somebody forces goes over it')
  quality.forced = null
  quality.floor = 0
})

/* ── When things go wrong ── */
test('a context that is lost and comes back shows the same field', async () => {
  const { engine, canvas, renderer, said } = await playing()
  const hall = engine.arena
  canvas.say('webglcontextlost')
  assert.equal(queue.length, 0)
  engine.setField(fieldOf(match([B], [C]))) // the match goes on meanwhile
  canvas.say('webglcontextrestored')
  const drawn = renderer.drawn
  frames(2)
  assert.ok(renderer.drawn > drawn)
  assert.ok(engine.arena !== hall, 'its stone was painted again')
  assert.deepEqual(shown(engine), ['p1_004_b', 'p2_001_c'])
  assert.deepEqual(said, [])
  engine.dispose()
})

test('lost three times in two minutes, it gives up, once, and lets go of everything', async () => {
  const { engine, canvas, renderer, said } = await playing()
  const listening = page.list.length
  for (let i = 0; i < 3; i++) { canvas.say('webglcontextlost'); canvas.say('webglcontextrestored') }
  canvas.say('webglcontextlost')
  assert.equal(said.length, 1)
  assert.match(said[0], /3 times/)
  assert.ok(renderer.disposed && renderer.freed)
  assert.equal(queue.length, 0)
  assert.equal(canvas.list.length, 0)
  assert.equal(page.list.length, listening - 1)
})

test('a context that does not come back is waited for only while the page is in sight', async (t) => {
  const { canvas, said } = await playing()
  t.mock.timers.enable({ apis: ['setTimeout'] })
  canvas.say('webglcontextlost')
  t.mock.timers.tick(3000)
  page.hidden = true
  page.say('visibilitychange')
  t.mock.timers.tick(60000)
  assert.deepEqual(said, [], 'a hidden page may be without one for as long as it likes')
  page.hidden = false
  page.say('visibilitychange')
  t.mock.timers.tick(3900)
  assert.deepEqual(said, [])
  t.mock.timers.tick(200)
  assert.equal(said.length, 1)
})

test('an error while drawing, or a shader the device refuses, gives the field back once', async () => {
  const quiet = console.error, warn = console.warn
  console.error = console.warn = () => {}
  try {
    const one = await playing()
    one.renderer.breaks = true
    one.engine.wake()
    frames(5)
    assert.equal(one.said.length, 1)
    assert.ok(one.renderer.freed && queue.length === 0)
    const two = await playing()
    two.renderer.debug.onShaderError({ getProgramInfoLog: () => 'no' }, {})
    two.engine.wake()
    frames(5)
    assert.match(two.said.join(), /shader/)
  } finally { console.error = quiet; console.warn = warn }
})

test('leaving, it takes its listeners, its frames and everybody along, whatever it was doing', async () => {
  const before = page.list.length
  const { engine, canvas, renderer, said } = await playing()
  const going = engine.setField(fieldOf(match([unit('p1_002_n'), unit('p1_005_m')], [D])))
  engine.dispose()
  engine.dispose()
  await going
  frames(5)
  assert.deepEqual([canvas.list.length, page.list.length, queue.length, engine.minis.size, engine.made.size], [0, before, 0, 0, 0])
  assert.ok(renderer.disposed && renderer.freed)
  assert.deepEqual(said, [], 'leaving is not failing')
})
