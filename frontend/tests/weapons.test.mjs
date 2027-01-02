// The giant weapons of the heroes (src/holograms/weapons.js): how they are made, held and swung. Numbers only.
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import { load } from './bundle.mjs'

const { WEAPONS, WEAPON_IDS, armsOf, lightOf, suitsOf, SKIN_THEME, UPRIGHT, BOW_LOOKS, weaponOf, buildBody, ARSENAL, HOLD, KINDS, stanceOf, madeAt, handAt, carried, RAMPS, sheetOf, litAt, poses } = await load(`
export { WEAPONS, WEAPON_IDS, armsOf, lightOf, suitsOf, weaponOf } from './holograms/weapons.js'
export { SKIN_THEME } from './holograms/themes.js'
export { BOW_LOOKS } from './holograms/model/bows.js'
export { buildBody } from './holograms/model/build.js'
export { ARSENAL } from './holograms/model/arsenal.js'
export { HOLD } from './holograms/model/gear.js'
export { KINDS, UPRIGHT, stanceOf, madeAt, handAt, carried } from './engine/stances.js'
export { RAMPS } from './vfx/textures.js'
export { sheetOf, litAt } from './engine/trail.js'
export * as poses from './engine/poses.js'
`)
const stage = readFileSync(new URL('../src/holograms/stage.js', import.meta.url), 'utf8')
const PORTRAITS = { guerreiro: ['guerreiro', 'guerreiro-solar'], mago: ['mago', 'mago-astral', 'mago-sombra'], arqueiro: ['arqueiro', 'arqueiro-esmeralda'],
  sacerdotisa: ['sacerdotisa', 'sacerdotisa-rosas', 'sacerdotisa-mares', 'sacerdotisa-cinzas'], encantadora: ['encantadora', 'encantadora-baile', 'encantadora-aurora', 'encantadora-cinzas'] }
const each = (what) => { for (const id of WEAPON_IDS) for (const portrait of PORTRAITS[WEAPONS[id].of]) what(id, { hero: true, portrait }, `${id} on ${portrait}`) }

test('there are six for each hero, with colours, an air and a paint that exist', () => {
  for (const hero of Object.keys(PORTRAITS)) assert.equal(WEAPON_IDS.filter(id => WEAPONS[id].of === hero).length, 6)
  for (const [id, w] of Object.entries(WEAPONS)) {
    assert.ok(RAMPS[w.ramp] && KINDS.includes(w.kind) && ARSENAL[id], id)
    assert.ok(stage.includes(`\n  ${w.particles}: { sprite`), id) // (its PARTICLES)
    assert.match(w.color + w.core, /^(#[0-9a-f]{6}){2}$/, id)
    assert.ok(w.from < w.to && w.hub > -0.1 && w.hub <= w.to, id)
  }
})

test('every look of every hero, the one they were made with too, has a weapon made to go with it', () => {
  const skins = Object.keys(SKIN_THEME)
  for (const hero of Object.keys(PORTRAITS)) {
    const own = skins.filter(skin => skin.startsWith(`skin_${hero}_`))
    assert.equal(own.length, 3, hero)
    for (const skin of [null, ...own]) assert.ok(suitsOf(hero, skin).length > 0, `${hero} in ${skin}`)
  }
  for (const [id, { of, suits }] of Object.entries(WEAPONS)) assert.ok(suits === null || (skins.includes(suits) && suits.startsWith(`skin_${of}_`)), id)
})

test('it takes the place of their own weapon, and only its hero can wear it', () => {
  each((id, card, name) => {
    const own = armsOf(card), arms = armsOf(card, id), side = WEAPONS[id].side > 0 ? 'right' : 'left'
    assert.equal(arms.wears, id, name)
    assert.equal(arms[side].item, id, name)
    assert.ok(!arms.sheathes && arms.carried === own.carried, `${name}: the old one is still carried`)
    for (const thing of [arms.left, arms.right]) assert.ok(!thing || ![own[side].item, 'arrow'].includes(thing.item), `${name}: ${thing?.item}`)
    assert.equal(stanceOf(card, id), WEAPONS[id].kind, name)
  })
  for (const id of WEAPON_IDS) {
    for (const [hero, [portrait]] of Object.entries(PORTRAITS)) if (hero !== WEAPONS[id].of) assert.equal(weaponOf({ portrait }, id), null)
    assert.equal(weaponOf({ portrait: 'necromante' }, id), null)
  }
  assert.equal(weaponOf({ portrait: 'mago' }, 'weapon_mago_nada'), null)
})

test('every one is built on each look of its hero, bigger than their own, where the light and the trail look for it', () => {
  each((id, card, name) => {
    const w = WEAPONS[id], key = `hero-${card.portrait}`, plain = buildBody(key, 1, armsOf(card)), body = buildBody(key, 1, armsOf(card, id))
    assert.ok(body.position.every(Number.isFinite), name)
    assert.ok(body.triangles <= plain.triangles + 2200, `${name}: ${body.triangles} triangles, ${plain.triangles} without it`)
    // (a body is kept with its arms hanging: the way it points is carried there from how it was made)
    const none = [0, 0, 0], made = UPRIGHT.has(w.kind) ? madeAt(w.kind) : HOLD[w.kind === 'bow' ? 'bow' : 'sword'].angles, hand = handAt(body.shoulder, w.side, none)
    const long = Math.hypot(...w.way), way = carried([w.side * w.way[0] / long, w.way[1] / long, w.way[2] / long], w.side, none, made)
    const reach = ({ position }) => { let most = 0; for (let i = 0; i < position.length; i += 3) { const d = way.map((_, k) => position[i + k] - hand[k]), along = d.reduce((n, v, k) => n + v * way[k], 0); if (Math.hypot(...d.map((v, k) => v - way[k] * along)) < 0.3) most = Math.max(most, along) } return most }
    const far = reach(body)
    assert.ok(Math.abs(far - w.to) < 0.2, `${name}: it ends ${far.toFixed(2)} from the hand, and is said to end at ${w.to}`)
  })
})

test('no instrument with a neck is held upside down: the body below the hand, and the neck up', () => {
  for (const name of ['alaude', 'bandolim', 'violino', 'violoncelo']) {
    const id = `weapon_encantadora_${name}`, w = WEAPONS[id], { hold } = ARSENAL[id]
    assert.ok(w.way[1] > 0.3 && w.from <= -0.3, name)
    assert.deepEqual(HOLD[hold].angles, madeAt(w.kind), name) // made as it is carried
  }
})

test('each bow of Dom Robinaldo is another one, and only his skins and the giant ones give light', () => {
  const card = { hero: true, portrait: 'arqueiro' }, skins = ['skin_arqueiro_cinzas', 'skin_arqueiro_ouro', 'skin_arqueiro_esmeralda'], looks = [null, ...skins].map(skin => armsOf(card, null, skin).left.look)
  assert.deepEqual([...looks].sort(), [...BOW_LOOKS].sort())
  assert.equal(lightOf(card), null)
  for (const skin of skins) {
    const own = lightOf(card, null, skin)
    assert.ok(own.from < 0 && own.to > 0 && own.air, skin)
    for (const id of WEAPON_IDS.filter(one => WEAPONS[one].of === 'arqueiro')) assert.equal(lightOf(card, id, skin).id, id) // the giant one has the last word
  }
  assert.equal(lightOf({ hero: true, portrait: 'mago' }, null, 'skin_mago_astral'), null)
})

test('the sheet a blade leaves goes through what was seen, fades, and only a fast one leaves it', () => {
  const at = (x) => ({ x, y: x * x, z: 0 }), samples = [0, 1, 2, 3].map(i => ({ inner: at(i), outer: at(i + 1), t: i * 0.03, lit: i / 3 }))
  const rows = sheetOf(samples, 0.12)
  assert.ok(rows.length > samples.length * 3)
  for (const s of samples) assert.ok(rows.some(r => Math.abs(r.outer.x - s.outer.x) < 1e-9 && Math.abs(r.outer.y - s.outer.y) < 1e-9))
  rows.forEach((r, i) => { assert.ok(r.age >= 0 && r.age <= 1 && r.lit >= 0 && r.lit <= 1); if (i) assert.ok(r.age <= rows[i - 1].age && r.inner.x >= rows[i - 1].inner.x) })
  assert.deepEqual([litAt(0), litAt(1.5), litAt(20)], [0, 0, 1])
  assert.deepEqual(sheetOf([], 1), [])
})

test('the kick of the heavy one changes neither when it lets go nor when it lands, and it ends', () => {
  const plain = poses.shotOf('bow', 600, 250, { hero: true }), heavy = poses.shotOf('bow', 600, 250, { hero: true, heavy: true })
  assert.deepEqual([heavy.D, heavy.release, heavy.ends], [plain.D, plain.release, plain.ends])
})
