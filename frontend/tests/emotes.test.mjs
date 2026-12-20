// The emotes: who has which, what each one draws, moves and sounds like, and that none can break the hologram
import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { load } from './bundle.mjs'

const store = {}
globalThis.localStorage ||= { getItem: k => store[k] ?? null, setItem: (k, v) => { store[k] = v } }
const { DANCES, restPose, standing, emblemPixels, hasEmblem, RECIPES, FREE_EMOTES, emotesOf, emotes } = await load(`
  export { DANCES } from './holograms/dances.js'
  export { restPose, standing } from './holograms/body.js'
  export { emblemPixels, hasEmblem } from './utils/emblems.js'
  export { RECIPES } from './utils/sfxRecipes.js'
  export { FREE_EMOTES, emotesOf, emotes } from './utils/emotes.js'
`)
const catalog = readFileSync(new URL('../../backend/src/main/java/com/neverlucky/login/cosmetics/CosmeticCatalog.java', import.meta.url), 'utf8')
const sold = [...catalog.matchAll(/item\("(emote_\w+)"[\s\S]*?Origin\.(\w+)/g)].map(([, id, origin]) => ({ id, origin }))

test('three free and ten in the shop, and each has its dance, its drawing and its sound', () => {
  assert.deepEqual(sold.filter(e => e.origin === 'FREE').map(e => e.id), FREE_EMOTES)
  assert.equal(sold.filter(e => e.origin === 'SHOP').length, 10)
  assert.deepEqual(Object.keys(DANCES).sort(), sold.map(e => e.id).sort())
  const drawings = new Set()
  for (const { id } of sold) {
    assert.ok(hasEmblem(id), id)
    drawings.add(JSON.stringify(emblemPixels(id)))
    assert.ok(RECIPES[id.replace('_', '.')], `${id} has no sound`)
  }
  assert.equal(drawings.size, sold.length, 'no two are alike')
})

test('every dance moves, stays within what a body can do and ends where it began', () => {
  for (const [id, dance] of Object.entries(DANCES)) {
    const seen = new Set()
    for (let ms = 0; ms <= dance.ms; ms += 20) {
      const p = standing(ms / 1000, 0, restPose()), b = { x: 0, hop: 0, yaw: 0, bend: 0, twist: 0, sx: 1, sy: 1, step: 0, charge: 0 }
      dance.at(ms / 1000, ms / dance.ms, p, b)
      const all = [...p.left, ...p.right, ...p.legs, p.shift, p.dip, p.tilt, p.nod, ...Object.values(b)]
      assert.ok(all.every(Number.isFinite), `${id} at ${ms}`)
      assert.ok(Math.abs(b.x) < 0.4 && b.hop > -0.02 && b.hop < 0.7 && p.dip < 0.25 && p.legs.every(l => l >= 0 && l <= 1.1), `${id} at ${ms}: ${JSON.stringify(b)}`)
      seen.add([...p.left, ...p.right, b.bend, b.hop].map(n => n.toFixed(2)).join())
      if (ms + 20 > dance.ms) assert.ok(Math.abs(b.bend) < 0.12 && b.hop < 0.05 && Math.abs(b.x) < 0.05, `${id} ends ${JSON.stringify(b)}`)
    }
    assert.ok(seen.size > 20, id)
    for (const [at] of dance.bursts) assert.ok(at < dance.ms, id)
    assert.deepEqual(dance.bursts.map(([at]) => at), dance.bursts.map(([at]) => at).sort((x, y) => x - y), id)
  }
})

test('a player has the free ones and what they own, whatever the server does not say', () => {
  assert.deepEqual(emotesOf([], []), FREE_EMOTES)
  const items = sold.map(({ id }) => ({ id, type: 'EMOTE' }))
  assert.deepEqual(emotesOf(items, [{ itemId: 'emote_ritual' }, { itemId: 'frame_bronze' }]), [...FREE_EMOTES, 'emote_ritual'])
})

test('one shown at a time on each side; what is not an emote is ignored', () => {
  assert.equal(emotes.show('player2', 'constructor_x'), false)
  assert.equal(emotes.show('player2', 'emote_aceno'), true)
  assert.equal(emotes.get('player2').id, 'emote_aceno')
  assert.equal(emotes.get('player1'), null)
  emotes.mute(true)
  assert.equal(emotes.get('player2'), null)
  emotes.mute(false)
  emotes.clear()
})
