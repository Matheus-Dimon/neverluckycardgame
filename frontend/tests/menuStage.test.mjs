// The five heroes of the main menu (src/menu/MenuHeroes.jsx and src/engine/menuStage.js): the menu never waits for them, and leaving it frees
// the graphics card. In Node, with a page and a renderer that only take notes; the figures are the real ones.
import assert from 'node:assert/strict'
import { readFileSync, readdirSync } from 'node:fs'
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
  get: (own, name) => own[name] ?? (name === 'getImageData' ? () => ({ data: new Uint8ClampedArray(1024 * 1024 * 4), width: 1024, height: 1024 }) : null) ?? (/^create/.test(String(name)) ? () => ({ addColorStop() {} }) : () => {}),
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

const { MenuStage, CAST, MenuHeroes, hologramSettings, heroCard, WEAPONS, looksOf } = await load(`
export { MenuStage, CAST } from './engine/menuStage.js'
export { default as MenuHeroes } from './menu/MenuHeroes.jsx'
export { hologramSettings } from './holograms/index.js'
export { heroCard } from './holograms/figures.js'
export { WEAPONS } from './holograms/weapons.js'
export { looksOf } from './menu/wardrobe.js'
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
    assert.equal(new Set(CAST.map(({ from }) => from)).size, CAST.length)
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

/* ── What they wear, and being touched ── */

const LOOKS = { guerreiro: { skin: 'skin_guerreiro_solar', weapon: 'weapon_guerreiro_lava' }, mago: { skin: null, weapon: null }, arqueiro: { skin: 'skin_arqueiro_ouro', weapon: null } }
const who = (stage, portrait) => stage.minis.find(mini => mini.one.portrait === portrait)
const ready = async (more) => {
  const all = made(more)
  await until(() => all.stage.raised, 'raised')
  frames(9)
  await until(() => all.told.length, 'ready')
  return all
}

test('they stand in the skins and with the weapons that are worn, and only who changes clothes is made again', async () => {
  const { stage } = await ready({ looks: LOOKS })
  const [warrior, mage, archer] = ['guerreiro', 'mago', 'arqueiro'].map(one => who(stage, one)), others = stage.minis.filter(mini => mini !== mage)
  assert.equal(warrior.unit.card.id, heroCard('guerreiro-solar').id)
  assert.deepEqual(warrior.weapon, { ...warrior.weapon, ...WEAPONS.weapon_guerreiro_lava })
  assert.equal(mage.weapon, null)
  assert.deepEqual([archer.unit.skin, archer.unit.card.id], ['skin_arqueiro_ouro', heroCard('arqueiro').id])
  // Chosen quickly, one after the other: they end in the last one, and the others are the same figures
  stage.wear({ ...LOOKS, mago: { skin: 'skin_mago_astral', weapon: 'weapon_mago_abismo' } })
  const last = { ...LOOKS, mago: { skin: null, weapon: 'weapon_mago_alma' } }
  stage.wear(last)
  await until(() => !stage.changing, 'changed')
  assert.ok(others.length === CAST.length - 1 && others.every(mini => stage.minis.includes(mini)))
  const dressed = who(stage, 'mago')
  assert.deepEqual(dressed.weapon, { ...dressed.weapon, ...WEAPONS.weapon_mago_alma })
  assert.equal(dressed.unit.skin, null)
  assert.equal(mage.root.parent, null, 'who it was before stays in the hall')
  assert.equal(dressed.root.position.x, 0)
  stage.dispose()
})

test('touched, each one strikes, shoots or casts, dances what it is told, and stands again in their place', async (t) => {
  t.mock.method(performance, 'now', () => now) // the clock of the frames
  const { stage } = await ready({ looks: LOOKS })
  for (const mini of stage.minis) {
    const { portrait } = mini.one
    assert.ok(stage.act(portrait), portrait)
    assert.ok(mini.actor.act)
    assert.equal(stage.act(portrait), false, 'one thing at a time')
    frames(5)
    assert.ok(mini.actor.act, 'over at once')
  }
  frames(150)
  stage.minis.forEach(mini => assert.equal(mini.actor, null, `${mini.one.portrait} never ends`))
  assert.ok(stage.act('mago', 'emote_aceno'))
  assert.ok(who(stage, 'mago').actor.dance)
  frames(90)
  stage.minis.forEach(mini => {
    assert.equal(mini.actor, null, `${mini.one.portrait} never rests`)
    assert.equal(Math.abs(mini.lean.rotation.x), 0, 'they lean back only on the field')
    assert.equal(Math.abs(mini.lean.position.z), 0)
  })
  assert.equal(stage.act('nobody'), false)
  // Touched again and again, they lose their balance, and recover it
  const [warrior] = stage.minis
  now += 5000
  for (let i = 0; i < 6 && !warrior.actor?.reel; i++) { stage.act('guerreiro'); if (warrior.actor.act) warrior.actor.act = null }
  assert.ok(warrior.actor.reel)
  frames(60)
  assert.equal(warrior.actor, null)
  stage.dispose()
})

test('they look at the pointer and then back, and who is under it is outlined', async () => {
  const { stage } = await ready()
  const stood = stage.minis.map(mini => mini.yaw.rotation.y), plain = stage.minis[0].uniforms.uOutline.value
  stage.look(300)
  stage.over('guerreiro')
  frames(40)
  assert.ok(stage.minis.every((mini, n) => mini.yaw.rotation.y > stood[n] + 0.05))
  assert.ok(stage.minis[0].uniforms.uOutline.value !== plain && stage.minis[1].uniforms.uOutline.value === plain)
  stage.look(null)
  stage.over(null)
  frames(90)
  stage.minis.forEach((mini, n) => assert.ok(Math.abs(mini.yaw.rotation.y - stood[n]) < 0.01))
  assert.equal(stage.minis[0].uniforms.uOutline.value, plain)
  stage.dispose()
})

test('with reduced motion they change clothes in one new picture, and make no gesture', async () => {
  const { stage, notes } = await ready({ calm: true })
  frames(9)
  assert.equal(stage.act('mago'), false)
  stage.look(200)
  await stage.wear(LOOKS)
  assert.deepEqual(stage.minis[0].weapon, { ...stage.minis[0].weapon, ...WEAPONS.weapon_guerreiro_lava })
  frames(9)
  const drawn = notes.filter(note => note === 'draw').length
  frames(40)
  assert.equal(notes.filter(note => note === 'draw').length, drawn)
  assert.equal(queue.length, 0)
  stage.dispose()
})

test('each hero of the menu wears what is worn in their places, and clothes are chosen only in the editing of a deck', () => {
  assert.deepEqual(looksOf({ 'HERO_SKIN:MAGE': 'a', 'HERO_WEAPON:ARCHER': 'x', BOARD: 'y' }), { guerreiro: { skin: null, weapon: null }, mago: { skin: 'a', weapon: null }, arqueiro: { skin: null, weapon: 'x' }, sacerdotisa: { skin: null, weapon: null }, encantadora: { skin: null, weapon: null } })
  const src = new URL('../src/', import.meta.url)
  const files = readdirSync(src, { recursive: true }).map(String).filter(name => /\.jsx?$/.test(name))
  assert.ok(files.length > 100)
  const read = (name) => readFileSync(new URL(name.replaceAll('\\', '/'), src), 'utf8')
  // Nobody asks for one thing to be worn: the server dresses the player in the whole look of a deck (PresetService.wear)
  assert.deepEqual(files.filter(name => /cosmetics(API)?\.(un)?equip\(/.test(read(name))), [])
  assert.deepEqual(files.filter(name => /<DeckLookPicker\b/.test(read(name))).map(name => name.split(/[\\/]/).pop()), ['LookSetup.jsx'])
})
