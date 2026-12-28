import test from 'node:test'
import assert from 'node:assert/strict'
import { Container, DOMAdapter, Texture } from 'pixi.js'
import { gsap } from 'gsap'
import { load } from './bundle.mjs'

// The particle engine without a browser: Pixi builds buffers and meshes without a GPU (it only asks
// a context how precise its shaders are), and the clock is turned by hand (50 ms a step)
const gl = { isContextLost: () => false, getShaderPrecisionFormat: () => ({ precision: 23 }) }
DOMAdapter.set({ ...DOMAdapter.get(), createCanvas: () => ({ getContext: () => gl }) })
let clock = 1000
performance.now = () => clock
globalThis.window ??= { innerWidth: 1366, innerHeight: 768 }
const { spellFX, combatFX, PixiPainter, painters, vfx, quality, strike, heal, shaft } = await load(`
  export { spellFX } from './components/SpellFX.js'
  export { combatFX, PixiPainter } from './components/CombatFX.jsx'
  export { painters } from './vfx/target.js'
  export { strike, heal, shaft } from './vfx/effects.js'
  export { vfx } from './vfx/engine.js'
  export { quality } from './utils/quality.js'`)

const app = { renderer: { context: { webGLVersion: 2 } }, stage: new Container(), ticker: { add() {}, remove() {} }, screen: { width: 1366, height: 768 } }
const start = async (level = 0) => {
  quality.level = level
  vfx.detach()
  vfx.attach(app)
  assert.equal(vfx.ready, false, 'not ready while the atlas is being painted')
  await new Promise(done => setTimeout(done, 0)) // with the clock still, one slice paints it all
  assert.ok(vfx.ready)
}
const run = (seconds) => {
  for (let t = 0; t < seconds; t += 0.05) {
    clock += 50
    vfx.tick()
  }
}
const impact = () => spellFX.impact('player1', 600, 400)
spellFX.setLook('player1', 'skin_guerreiro_solar', 'LEGENDARY')
const CAPS = { ground: [96, 64, 40], mid: [1500, 1000, 600], top: [1500, 1000, 600] }

test('the particle pools never hold more than the quality level allows', async () => {
  for (const level of [0, 1, 2]) {
    await start(level)
    for (let i = 0; i < 40; i++) impact()
    for (const [name, pool] of Object.entries(vfx.pools)) {
      assert.ok(pool.top <= CAPS[name][level], `${name} at level ${level}: ${pool.top}`)
      assert.equal(pool.data.length, CAPS[name][level] * 28, 'a fixed buffer: nothing is allocated per particle')
    }
    assert.equal(vfx.pools.top.top, CAPS.top[level], 'the ceiling is reached, not passed')
    run(5)
  }
})

test('when everything has died nothing is drawn, so the canvas can sleep', async () => {
  await start()
  impact()
  run(0.05)
  assert.ok(vfx.busy && vfx.pools.top.mesh.visible)
  run(5)
  assert.equal(vfx.busy, false) // CombatFX: sleepWhenIdle
  for (const pool of Object.values(vfx.pools)) assert.equal(pool.mesh.visible, false)
  assert.equal(vfx.strips.mesh.visible, false)
})

test('what died does not play again when the clock starts over', async () => {
  await start()
  for (let i = 0; i < 6; i++) impact()
  run(5)
  // whatever is still written in the pools is marked: none of it may be drawn again
  const OLD = 999
  for (const pool of Object.values(vfx.pools)) for (let i = 0; i < pool.until.length; i++) pool.data[i * 28 + 4] = OLD
  impact() // smaller than the six before it: the old clock's slots would reach past it
  for (const [name, pool] of Object.entries(vfx.pools)) {
    for (let i = 0; i < pool.top; i++) assert.notEqual(pool.data[i * 28 + 4], OLD, `${name} ${i} is from before the clock started over`)
  }
  run(5)
  quality.level = 0
})

/* ── Blows, arrows and cures (vfx/effects.js) ──────────────── */

/** How many particles are in the air or about to be. */
const alive = () => Object.values(vfx.pools).reduce((sum, pool) => sum + pool.until.filter(t => t > vfx.now()).length, 0)

test('blows and cures are rich on a good device and light on a slow one, and a harder blow shows more', async () => {
  const BUDGET = [115, 75, 40] // the most particles one of them may ask for, by quality level
  const kinds = ['slash', 'claw', 'bite', 'stab', 'heavy', 'arrow', 'stone', 'blunt']
  const asked = []
  for (const level of [0, 1, 2]) {
    await start(level)
    const count = (play) => {
      play()
      const n = alive()
      assert.ok(n > 0 && n <= BUDGET[level], `level ${level}: ${n} particles`)
      run(5)
      assert.equal(vfx.busy, false, 'nothing stays behind')
      return n
    }
    asked[level] = kinds.map((kind) => {
      const [soft, hard] = [3, 9].map(damage => count(() => strike(600, 400, 100, { kind, damage, angle: -1 })))
      assert.ok(hard > soft, `${kind} at level ${level}: ${soft} and ${hard}`)
      return hard
    })
    asked[level].push(count(() => heal(600, 400, 100)))
  }
  for (const i of asked[0].keys()) assert.ok(asked[0][i] > asked[1][i] && asked[1][i] > asked[2][i], [...kinds, 'heal'][i])
})

test('a whole side is cured alike: every ribbon finds room, and the threads come round all of them or none', async () => {
  for (const level of [0, 1, 2]) {
    await start(level)
    const { strips } = vfx, { strip } = strips
    strips.strip = function (points, style, n = points.length) {
      assert.ok(this.count + (n - 1) * 6 <= this.room, `a ribbon is left out at level ${level}`)
      strip.call(this, points, style, n)
    }
    for (const many of [1, 2, 3, 5, 10]) {
      for (let i = 0; i < many; i++) heal(100 + i * 100, 400, 100)
      for (let t = 0; t < 2; t += 0.02) {
        clock += 20
        vfx.tick()
        assert.equal(vfx.ribbons.length % many, 0, `${many} cured at level ${level}, after ${t.toFixed(2)} s`)
      }
      run(3)
    }
  }
})

test('an arrow crosses the board in a few particles, and goes out by itself if its flight is dropped', async () => {
  for (const [level, options, budget] of [[0, {}, 45], [1, {}, 35], [2, {}, 0], [0, { plain: true }, 0]]) {
    await start(level)
    for (const lands of [true, false]) {
      const arrow = shaft(120, 0, options)
      let most = 0
      for (let x = 200; x <= 800; x += 40) {
        arrow.step(x, 300)
        clock += 16
        vfx.tick()
        most = Math.max(most, alive())
        assert.ok(vfx.strips.drawn > 0 && vfx.strips.drawn <= 700, `${vfx.strips.drawn} vertices`)
      }
      if (lands) arrow.end()
      assert.ok(budget ? most > 0 && most <= budget : most === 0, `level ${level}: ${most}`)
      run(lands ? 1 : 3)
      assert.equal(vfx.busy, false, lands ? 'landed' : 'dropped')
    }
  }
})

test('an arrow says whether the canvas draws it, sticks in what it hits and is gone soon after', async () => {
  const from = { x: 200, y: 600 }, to = { x: 700, y: 300 }, move = ['arrow', 800, null, { flight: 200, over: 40, size: 120 }]
  await start()
  assert.equal(combatFX.projectile(from, to, ...move), false, 'the canvas is not there: the hologram has to draw its own')
  const leave = painters.take(Object.assign(new PixiPainter(), { app, textures: { arrow: Array.from({ length: 16 }, () => Texture.WHITE) } }))
  gsap.ticker.remove(gsap.updateRoot) // its clock is turned by hand too
  gsap.updateRoot(clock / 1000)
  window.matchMedia = () => ({ matches: true })
  assert.equal(combatFX.projectile(from, to, ...move), false, 'nothing flies with reduced motion')
  delete window.matchMedia
  const before = app.stage.children.length
  assert.equal(combatFX.projectile(from, to, ...move), true)
  const arrow = app.stage.children.at(-1), places = []
  for (let t = 0; t < 1.5; t += 0.02) {
    clock += 20
    gsap.updateRoot(clock / 1000)
    vfx.tick()
    if (!arrow.destroyed) places.push(Math.hypot(arrow.x - to.x, arrow.y - to.y))
  }
  assert.ok(places[0] > 400 && places[12] < 40, 'it is there when the blow lands')
  assert.ok(places.slice(12).every(d => d < 45) && places.length > 25 && places.length < 45, `it stays in it for a moment: ${places.length} frames`)
  assert.equal(app.stage.children.length, before)
  run(3)
  assert.equal(vfx.busy, false)
  gsap.ticker.sleep()
  leave()
  assert.equal(combatFX.ready, false, 'the seat is given back')
})
