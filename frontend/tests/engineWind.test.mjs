// The wind of the hall (src/engine/wind.js) and what the units do while they wait (breath.js, unitBreath): numbers only, on the real figures.
import assert from 'node:assert/strict'
import test from 'node:test'
import { load } from './bundle.mjs'

const { motes, windAt, carriedAt, WIND, CARRIED, WAY, CALM, feel, unitBreath, unitRise, Breath, ROSTER, cardById, Figures, Miniature, budgetOf, lightUniforms, build, BONE, modelUniforms } = await load(`
export * from './engine/wind.js'
export { motes } from './engine/motes.js'
export { Breath, unitBreath, unitRise } from './engine/breath.js'
export { ROSTER } from './holograms/model/roster.js'
export { cardById } from './holograms/figures.js'
export { Figures, Miniature } from './engine/miniature.js'
export { budgetOf } from './engine/budget.js'
export { lightUniforms } from './engine/light.js'
export { modelUniforms } from './holograms/model/material.js'
export { BONE } from './holograms/model/rig.js'
export * as build from './holograms/model/build.js'
`)
const vector = () => ({ set(x, y, z, w) { Object.assign(this, { x, y, z, w }); return this } })
const SPOTS = [[0, 0], [-3, 2], [3, -2]]

test('one wind: always there, never sudden, with a gust now and then that crosses the field', () => {
  for (const [x, z] of SPOTS) {
    let last = windAt(0, x, z), gusts = 0, high = false, blowing = 0
    for (let t = 0; t < 600; t += 0.05) {
      const now = windAt(t, x, z)
      assert.ok(now > 0.1 && now < 1.25, `${now} at ${t}`)
      assert.ok(Math.abs(now - last) < 0.05, `it jumps at ${t}`)
      if (now > 0.8) blowing++
      if (now > 0.8 && !high) gusts++
      high = now > 0.8 || (high && now > 0.5)
      last = now
    }
    assert.ok(gusts >= 6 && gusts <= 40, `${gusts} gusts in ten minutes`)
    assert.ok(blowing / 12000 < 0.2, 'it is a gust, not the weather')
  }
  // Whoever is further on feels the same thing later
  const far = 4 * WAY.x + 1 * WAY.z
  for (const t of [3, 47, 130]) assert.ok(Math.abs(windAt(t, 0, 0) - windAt(t + far * 0.55, 4, 1)) < 1e-9)
  assert.ok(Math.abs(Math.hypot(WAY.x, WAY.z) - 1) < 0.001)
})

test('the graphics card works out the same wind as the scene', () => {
  const body = WIND.slice(WIND.indexOf('{') + 1, WIND.lastIndexOf('}')).replace(/float /g, 'let ')
  const js = new Function('t', 'at', `const { sin, max, min } = Math, NL_WAY = [${WAY.x}, ${WAY.z}], dot = (a, b) => a[0] * b[0] + a[1] * b[1], clamp = (v, a, b) => max(a, min(b, v)); ${body}`)
  for (const [x, z] of SPOTS) for (let t = 0; t < 200; t += 0.7) assert.ok(Math.abs(js(t, [x, z]) - windAt(t, x, z)) < 1e-3, `at ${t}`)
})

test('it blows the same way for everybody, whichever way they look', () => {
  for (const yaw of [0, 0.7, Math.PI, -2.1]) {
    const { x, y } = feel(vector(), yaw, 1, 0) // in the figure's own axes
    assert.ok(Math.abs(x * Math.cos(yaw) + y * Math.sin(yaw) - WAY.x) < 1e-9)
    assert.ok(Math.abs(-x * Math.sin(yaw) + y * Math.cos(yaw) - WAY.z) < 1e-9)
  }
})

const cards = Object.keys(ROSTER).map(id => cardById(id)).filter(Boolean)
test('every unit breathes less than any hero, and no two of a row at the same time', () => {
  assert.ok(cards.length > 60)
  const chest = vector()
  let most = 0
  for (const card of cards) for (let t = 0; t < 12; t += 0.1) { unitRise(unitBreath(card, 3.3, t), chest); most = Math.max(most, chest.y) }
  assert.ok(most > 0.008)
  for (const portrait of ['guerreiro', 'mago', 'arqueiro']) {
    const hero = new Breath({ portrait }, 'hero:x')
    let far = 0
    for (let t = 0; t < 20; t += 1 / 30) { hero.step(1 / 30, 1); hero.rise(chest); far = Math.max(far, chest.y) }
    assert.ok(far > most * 1.05, `${portrait}: ${far.toFixed(4)} and a unit ${most.toFixed(4)}`)
  }
  const at = Array.from({ length: 7 }, (_, i) => unitBreath(cards[0], i * 1.37, 9).at % 1)
  assert.ok(new Set(at.map(v => v.toFixed(2))).size >= 6, at.join())
})

test('on the field: the cloth takes the wind of its place, the chest fills, and whoever is still or frozen does neither', () => {
  const figures = new Figures({ ...build, ROSTER }), pixel = { value: 0.001 }, light = lightUniforms()
  const unit = { id: 'a1', side: 'mine', card: cards[0], skin: null, frame: null }
  const mini = new Miniature(figures, unit, { light, pixel, budget: budgetOf(0) }), u = mini.uniforms
  const seen = () => JSON.stringify([u.uWind.value, u.uChest.value, u.uBend.value, u.uPose.value, u.uArmL.value])
  mini.set(unit)
  mini.update(10, false, 0, 0.03); const one = seen()
  assert.equal(u.uWind.value.z, windAt(10, mini.now.x, mini.now.z))
  mini.update(11, false, 0, 0.03)
  assert.notEqual(seen(), one)
  mini.update(12, true, 0, 0.03); const calm = seen()
  mini.update(15, true, 0, 0.03)
  assert.equal(seen(), calm)
  assert.equal(u.uWind.value.z, CALM)
  assert.equal(u.uChest.value.y, 0)
  mini.set({ ...unit, frozen: true })
  mini.update(19, false, 0, 0.03)
  assert.equal(seen(), calm)
})

test('capes and skirts are there to be blown, and the holograms of the cards, with no wind, stay as they were', () => {
  let capes = 0, skirts = 0
  for (const card of cards) {
    const { data } = build.buildBody(build.specOf(card), 1), bones = new Set()
    for (let v = 0; v < data.length; v += 4) bones.add(Math.round(data[v]))
    if (bones.has(BONE.cape)) capes++
    if (bones.has(BONE.hem)) skirts++
  }
  assert.ok(capes > 30 && skirts > 60, `${capes} capes, ${skirts} skirts`)
  const { uWind } = modelUniforms({}, {}, build.buildBody(build.specOf(cards[0]), 1), null, '#fff')
  assert.equal(uWind.value.z, 0) // (its strength)
})

test('what the wind carries always goes on, quicker in a gust, and the graphics card knows how far', () => {
  let last = carriedAt(0), slow = 9, quick = 0
  for (let t = 0.1; t < 600; t += 0.1) {
    const now = carriedAt(t), step = (now - last) / 0.1
    assert.ok(step > 0.02, `it stops or goes back at ${t}: ${step}`)
    slow = Math.min(slow, step); quick = Math.max(quick, step); last = now
  }
  assert.ok(quick > slow * 2)
  const js = new Function('t', 'nlWind', 'vec2', CARRIED.slice(CARRIED.indexOf('{') + 1, CARRIED.lastIndexOf('}')))
  for (const t of [0, 12.3, 77]) assert.ok(Math.abs(js(t, (h) => windAt(h), () => 0) - carriedAt(t)) < 1e-9)
})

test('what floats is weather and not news: few, dim and dull, fewer at each level, and none where nothing moves', () => {
  const fires = [{ x: -4, y: 1, z: 0, colors: ['#ffc24d', '#f27821'] }, { x: 4, y: 1, z: 0, colors: ['#ffc24d', '#f27821'] }]
  const air = motes(fires, [], { value: 0 }, { x: -6, y: -4, width: 12, height: 8 }), { aSeed, aColor } = air.geometry.attributes
  const kinds = {}
  for (let i = 0; i < aSeed.count; i++) {
    const kind = aSeed.getW(i), light = Math.max(aColor.getX(i), aColor.getY(i), aColor.getZ(i)), dull = light - Math.min(aColor.getX(i), aColor.getY(i), aColor.getZ(i))
    kinds[kind] = (kinds[kind] || 0) + 1
    if (kind === 5 || kind === 6) assert.ok(light < 0.55 && dull < 0.2, 'dust with a colour that says something')
  }
  assert.ok(kinds[5] > 20 && kinds[6] > 8 && kinds[7] === 6 && aSeed.count < 120, JSON.stringify(kinds))
  const drawn = [0, 1, 2].map(level => { air.userData.set(budgetOf(level).motes, 1); return air.visible ? air.geometry.drawRange.count : 0 })
  assert.ok(drawn[0] > drawn[1] && drawn[1] > drawn[2] && drawn[2] === 0, drawn.join())
})
