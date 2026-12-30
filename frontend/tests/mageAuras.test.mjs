// The magic round the two mages of the night and of the stars: on the field (src/engine/plotScene.js) and in the previews (stage.js).
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import { load } from './bundle.mjs'

const { PlotScene, lightUniforms, budgetOf, SKIN_THEME, WEAPON_IDS } = await load(`
export { PlotScene } from './engine/plotScene.js'
export { lightUniforms } from './engine/light.js'
export { budgetOf } from './engine/budget.js'
export { SKIN_THEME } from './holograms/themes.js'
export { WEAPON_IDS } from './holograms/weapons.js'
`)
const MAGES = ['skin_mago_sombra', 'skin_mago_astral'], FIRST = 18 // the first kind of AIR that is of an aura
const unit = (side, skin, weapon = null) => ({ side, skin, weapon, hero: true, card: { portrait: skin ? skin.split('_')[1] : 'mago' } })
const field = (...heroes) => { const plots = new PlotScene(lightUniforms()); plots.set(heroes, hero => ({ x: 0, z: hero.side === 'mine' ? 2 : -2, scale: 1 })); return plots }
const kinds = (plots, upTo = plots.always + plots.spare) => Array.from({ length: upTo }, (_, i) => plots.air.geometry.getAttribute('iKind').getX(i))

test('each of the two has an aura of their own, and nobody else pays for one', () => {
  const [shade, astral] = MAGES.map(skin => new Set(kinds(field(unit('mine', skin))).filter(k => k >= FIRST)))
  assert.ok(shade.size >= 5 && astral.size >= 5)
  assert.ok(![...shade].some(k => astral.has(k)), 'they share a trick')
  const plain = field(unit('mine', null))
  for (const skin of [null, ...Object.keys(SKIN_THEME).filter(id => !MAGES.includes(id))]) assert.ok(!kinds(field(unit('mine', skin))).some(k => k >= FIRST), String(skin))
  for (const skin of MAGES) assert.ok(field(unit('mine', skin)).always - plain.always <= 26, skin)
})

test('there is room for both of them with the heaviest weapons, and the lighter levels draw less', () => {
  const heavy = (side) => WEAPON_IDS.filter(id => id.startsWith('weapon_mago')).map(id => MAGES.map(skin => unit(side, skin, id))).flat()
  for (const mine of heavy('mine')) for (const theirs of heavy('theirs')) {
    const plots = field(mine, theirs), room = plots.air.geometry.getAttribute('iKind').count
    assert.ok(plots.always + plots.spare <= room, `${plots.always + plots.spare} in ${room}`)
  }
  const plots = field(...MAGES.map((skin, i) => unit(['mine', 'theirs'][i], skin))), drawn = ['high', 'medium', 'low'].map((_, level) => { plots.setLevel(budgetOf(level).motes); return plots.air.geometry.instanceCount })
  assert.ok(drawn[0] > drawn[1] && drawn[1] > drawn[2], String(drawn))
  // What makes each who they are stays at the lightest: the mouth of the night, the galaxy with its orbits and planets
  for (const kind of [18, 23, 24, 25]) assert.ok(kinds(plots, plots.always).includes(kind), String(kind))
})

test('the aura goes where its hero goes and leaves with them', () => {
  const plots = field(unit('mine', MAGES[0]))
  assert.equal(plots.auras.value[0].w, 0, 'seen before anybody stands there')
  plots.stands('mine', { x: 1, y: 0.2, z: 3 }, 0.4)
  assert.deepEqual(plots.auras.value[0].toArray(), [1, 0.2, 3, 0.4])
  assert.deepEqual(plots.feet[0].toArray(), [1, 3])
  plots.stands('mine', { x: 1, z: 3 })
  assert.deepEqual(plots.auras.value[0].toArray(), [1, 0, 3, 1])
  // Who leans takes it along
  plots.stands('mine', { x: 1, y: 0, z: 3 }, 1, { x: 1, y: 3, z: -1 })
  assert.deepEqual(plots.axes.value[0].toArray().map(v => +v.toFixed(3)), [0, 0.6, -0.8])
})

test('the previews and the portraits have them too, each piece with its drawing', () => {
  const read = (path) => readFileSync(new URL(path, import.meta.url), 'utf8').replace(/\r\n/g, '\n')
  const stage = read('../src/holograms/stage.js'), pieces = read('../src/components/CosmeticFX.jsx'), css = read('../src/styles/cosmetic-fx.css')
  const cells = /const CELL = \{([^}]*)\}/.exec(stage)[1]
  for (const [, name] of stage.matchAll(/cell: '(\w+)'/g)) assert.ok(cells.includes(`${name}:`) && stage.includes(`cell(CELL.${name},`), name)
  const numbers = [...cells.matchAll(/: (\d+)/g)].map(m => Number(m[1]))
  assert.ok(new Set(numbers).size === numbers.length && Math.max(...numbers) < 16)
  for (const skin of MAGES) {
    const [, back, sparks] = new RegExp(`${skin}: \\{ back: '(\\w+)', disc: true, sparks: \\[(.*?)\\]\\]?[ ,}]`).exec(pieces)
    assert.ok(css.includes(`.skin-fx-back[data-back="${back}"] .skin-fx-disc {`), back)
    for (const [, kind] of sparks.matchAll(/'(\w+)'/g)) assert.ok(css.includes(`.fx-p--${kind} > i {`), kind)
  }
  assert.ok(!/\[data-skin="skin_mago_sombra"\] :is[^}]*(hue-rotate|grayscale)/.test(css), 'its own portrait is painted over')
})
