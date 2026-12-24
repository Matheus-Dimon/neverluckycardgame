import test from 'node:test'
import assert from 'node:assert/strict'
import { Container, DOMAdapter } from 'pixi.js'
import { load } from './bundle.mjs'

// The particle engine without a browser: Pixi builds buffers and meshes without a GPU (it only asks
// a context how precise its shaders are), and the clock is turned by hand (50 ms a step)
const gl = { isContextLost: () => false, getShaderPrecisionFormat: () => ({ precision: 23 }) }
DOMAdapter.set({ ...DOMAdapter.get(), createCanvas: () => ({ getContext: () => gl }) })
let clock = 1000
performance.now = () => clock
globalThis.window ??= { innerWidth: 1366, innerHeight: 768 }
const { spellFX, vfx, quality } = await load(`
  export { spellFX } from './components/SpellFX.js'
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
