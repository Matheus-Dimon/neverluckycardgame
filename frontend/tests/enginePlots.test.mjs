// The ground each hero fights from (src/engine/plots.js): what it is made of, for each hero and each look.
import assert from 'node:assert/strict'
import test from 'node:test'
import { load } from './bundle.mjs'

const { KINDS, REACH, plotOf, RAMPS, SKIN_THEME, layout: L } = await load(`
export { KINDS, REACH, plotOf } from './engine/plots.js'
export { RAMPS } from './vfx/textures.js'
export { SKIN_THEME } from './holograms/themes.js'
export * as layout from './engine/layout.js'
`)
const at = (portrait, skin = null) => plotOf({ side: 'mine', card: { portrait }, skin })
const SKINS = Object.keys(SKIN_THEME).map(skin => [skin.split('_')[1], skin])

test('swords and shields round a warrior, arrows round an archer, mist and runes round a mage', () => {
  const what = (plot) => new Set(plot.stands.map(([name]) => name))
  const warrior = at('guerreiro'), archer = at('arqueiro'), mage = at('mago')
  assert.ok(what(warrior).has('sword') && what(warrior).has('kite') && what(warrior).has('round'))
  assert.ok(archer.stands.filter(([name]) => name === 'arrow').length >= 8)
  assert.ok(mage.runes === 1 && mage.mist > Math.max(warrior.mist, archer.mist))
  assert.equal(new Set([warrior, archer, mage].map(p => p.kind)).size, 3)
})

test('the look worn changes the ground of each hero, and says always the same', () => {
  const dress = (p) => JSON.stringify([p.magic, p.glow, p.cover, p.cracks, p.specks, p.rays, p.air])
  let changed = 0
  for (const [hero, skin] of SKINS) {
    assert.deepEqual(at(hero, skin), at(hero, skin))
    if (dress(at(hero, skin)) !== dress(at(hero))) changed++
  }
  assert.equal(changed, SKINS.length, 'a look that is not seen on the ground')
})

test('every hero and rival has a whole ground, inside its own room, with nothing tall before the feet', () => {
  for (const portrait of ['guerreiro', 'arqueiro', 'mago', 'john', 'orc', 'golem', 'necromante', 'esqueleto', 'dragao', 'barao', 'trevo', 'nobody']) {
    const plot = at(portrait)
    assert.ok(KINDS.includes(plot.kind) && RAMPS[plot.ramp] && plot.soil.length === 3 && plot.magic && plot.glow, portrait)
    for (const [name, x, z] of plot.stands) {
      assert.ok(Math.hypot(x * REACH.x, z * REACH.z) < L.PLOT.radius, `${portrait}: ${name} stands outside`)
      if (['sword', 'kite', 'round', 'crystal', 'rock'].includes(name)) assert.ok(!(z > 0.5 && Math.abs(x) < 0.4), `${portrait}: ${name} hides the feet`)
    }
  }
})
