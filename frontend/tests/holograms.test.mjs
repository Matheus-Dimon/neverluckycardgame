import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { load } from './bundle.mjs'

const { GAITS } = await load(`export { GAITS } from './holograms/gaits.js'`)
const { CARD_OPTIONS, TOKENS } = await load(`export { CARD_OPTIONS, TOKENS } from './utils/cards.js'`)

const size = (name) => {
  const png = readFileSync(new URL(`../public/holo/${name}.png`, import.meta.url))
  return { w: png.readUInt32BE(16) / 2, h: png.readUInt32BE(20) }
}
const CARD = 180, PORTRAIT = 224 // the height of what the card and the portrait show, in pixels

test('every unit has a whole body: something below what its card shows, or a drawing with nothing missing', () => {
  const units = [...CARD_OPTIONS.P1, ...CARD_OPTIONS.P2, TOKENS.P1, TOKENS.P2].filter(c => c.kind !== 'spell')
  for (const { id } of units) {
    assert.ok(GAITS[id], `${id} has no gait`)
    const { h } = size(id)
    if (GAITS[id] === 'whole') assert.equal(h, CARD, id)
    else assert.ok(h > CARD * 1.5, `${id}: ${h}`)
  }
  // The spiders and the moth are drawn whole on their cards
  assert.deepEqual(units.map(c => c.id).filter(id => GAITS[id] === 'whole'), ['p2_005', 'p2_033', 'p2_050'])
})

test('every hero, character and rival has a body from the head to the ground', () => {
  const heroes = Object.keys(GAITS).filter(name => name.startsWith('hero-'))
  assert.ok(heroes.length >= 28, String(heroes.length))
  for (const name of heroes) {
    const { w, h } = size(name)
    assert.ok(h > PORTRAIT * 2, `${name}: ${h}`)
    assert.equal(`${w}/${h}`, '272/464', name) // the picture without holograms counts on it (hero-stage.css)
  }
})
