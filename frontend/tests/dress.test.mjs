// What the skins change in the figures of the heroes (src/holograms/dress.js) and the great shield that goes with
// each weapon and skin (src/holograms/model/bulwark.js). Numbers only, and the strips of the shop on the disk.
import assert from 'node:assert/strict'
import { existsSync, readFileSync, statSync } from 'node:fs'
import test from 'node:test'
import { load } from './bundle.mjs'

const { DRESS, dressOf, REGALIA, SHIELD_LOOKS, WEAPONS, WEAPON_IDS, armsOf, wornBy, shieldOf, buildBody, dyed, classOf, SKIN_THEME, skinPortrait } = await load(`
export { DRESS, dressOf } from './holograms/dress.js'
export { REGALIA } from './holograms/model/regalia.js'
export { SHIELD_LOOKS } from './holograms/model/bulwark.js'
export { WEAPONS, WEAPON_IDS, armsOf, wornBy, shieldOf } from './holograms/weapons.js'
export { buildBody } from './holograms/model/build.js'
export { dyed, classOf } from './holograms/model/dye.js'
export { SKIN_THEME } from './holograms/themes.js'
export { skinPortrait } from './utils/cosmeticLook.js'
`)
const at = (path) => new URL(path, import.meta.url)
const warrior = { hero: true, portrait: 'guerreiro' }
const cardOf = (id) => ({ hero: true, portrait: skinPortrait(id, DRESS[id].of) })
const lookOf = (arms) => arms.left?.look || arms.right?.look

test('a skin dresses its own hero and nobody else, in things that exist', () => {
  for (const [id, dress] of Object.entries(DRESS)) {
    assert.ok(SKIN_THEME[id], id)
    assert.ok(dress.wears.every(name => REGALIA[name]), id)
    assert.ok(!dress.shield || SHIELD_LOOKS.includes(dress.shield), id)
    assert.equal(dressOf(cardOf(id), id).id, id)
    for (const of of ['guerreiro', 'mago', 'arqueiro']) if (of !== dress.of) assert.equal(dressOf({ portrait: of }, id), null)
  }
  assert.equal(dressOf(warrior, null), null)
})

test('every skin of Godofredo has a helmet and a shield of its own, and so has every weapon of his', () => {
  const skins = Object.keys(DRESS).filter(id => DRESS[id].of === 'guerreiro'), weapons = WEAPON_IDS.filter(id => WEAPONS[id].of === 'guerreiro')
  assert.equal(new Set(skins.map(id => DRESS[id].wears[0])).size, 3)
  const looks = [null, ...skins].map(skin => lookOf(armsOf(cardOf(skin || 'skin_guerreiro_inverno'), null, skin))).concat(weapons.map(id => lookOf(armsOf(warrior, id))))
  assert.equal(new Set(looks).size, skins.length + 1 + weapons.length, looks.join())
  // The weapon in his hand has the last word, whatever he wears
  for (const id of weapons) for (const skin of skins) assert.equal(lookOf(armsOf(cardOf(skin), id, skin)), WEAPONS[id].shield)
  for (const id of weapons) assert.ok(shieldOf(warrior, id), id)
  assert.equal(shieldOf({ portrait: 'mago' }, 'weapon_mago_alma'), null)
})

test('dressed, the figures are whole, different from the original and light enough', () => {
  for (const id of Object.keys(DRESS)) {
    const card = cardOf(id), key = `hero-${card.portrait}`, plain = buildBody(key, 1, armsOf(card)), body = buildBody(key, 1, wornBy(card, id))
    assert.ok(body.position.every(Number.isFinite), id)
    assert.notEqual(body.position.length, plain.position.length, id)
    assert.ok(body.triangles < plain.triangles + 4000, `${id}: ${body.triangles} triangles, ${plain.triangles} without it`)
  }
})

test('the shield is most of the height of who carries it from chest to knee, and the weapon is small beside it', () => {
  const arms = armsOf(warrior), without = { ...arms, left: arms.left?.item === 'bulwark' ? undefined : arms.left, right: arms.right?.item === 'bulwark' ? undefined : arms.right }
  assert.ok([arms.left?.item, arms.right?.item].includes('bulwark'))
  assert.ok(buildBody('hero-guerreiro', 1, arms).triangles > buildBody('hero-guerreiro', 1, without).triangles)
  for (const id of WEAPON_IDS.filter(one => WEAPONS[one].of === 'guerreiro')) assert.ok(WEAPONS[id].to < 0.95, `${id} reaches ${WEAPONS[id].to}`)
})

test('the paint keeps the light of the picture, leaves the face alone and is the same every time', () => {
  assert.deepEqual([classOf(120, 122, 125), classOf(200, 40, 30), classOf(40, 150, 60), classOf(220, 170, 60)], ['metal', 'cloth', 'cloth', 'gold'])
  const picture = () => ({ width: 8, height: 2, data: Uint8ClampedArray.from({ length: 64 }, (_, i) => (i % 4 === 3 ? 255 : 20 + 12 * (Math.floor(i / 4) % 8))) })
  const rects = [{ rect: [0, 0, 8, 1] }, { rect: [0, 1, 8, 1] }], paint = { keep: [1], metal: ['#000000', '#ff0000', '#ffffff'] }
  const one = picture(), two = picture()
  dyed(one, rects, paint)
  dyed(two, rects, paint)
  assert.deepEqual(one.data, two.data)
  assert.deepEqual([...one.data.slice(32)], [...picture().data.slice(32)], 'the part that is kept')
  const reds = Array.from({ length: 8 }, (_, x) => one.data[x * 4])
  assert.ok(reds.every((v, x) => !x || v >= reds[x - 1]) && reds[7] > reds[0] + 60, reds.join())
})

test('every skin and weapon, and each hero as they were made, has its moving picture', () => {
  const need = [...WEAPON_IDS.map(id => `weapons/${id}`), ...['skin_guerreiro', 'skin_mago', 'skin_arqueiro', 'skin_sacerdotisa', 'skin_encantadora', ...Object.keys(SKIN_THEME)].map(id => `skins/${id}`)]
  for (const name of need) {
    const file = at(`../public/holo/${name}.webp`)
    assert.ok(existsSync(file), name)
    assert.ok(statSync(file).size < 200 * 1024, name)
  }
  const catalog = readFileSync(at('../../backend/src/main/java/com/neverlucky/login/cosmetics/CosmeticCatalog.java'), 'utf8')
  const sold = [...catalog.matchAll(/item\("(skin_\w+)"/g)].map(([, id]) => id)
  assert.deepEqual(sold.sort(), Object.keys(SKIN_THEME).sort())
})
