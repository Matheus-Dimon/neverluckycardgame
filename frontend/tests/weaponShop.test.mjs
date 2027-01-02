import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { TYPE_ORDER, lookOf } from '../src/utils/cosmeticLook.js'
import { SHOP_TEXTS } from '../src/utils/translationsShop.js'
import { WEAPONS, WEAPON_IDS } from '../src/holograms/weapons.js'

const read = (path) => readFileSync(new URL(path, import.meta.url), 'utf8').replace(/\r\n/g, '\n')
const catalog = read('../../backend/src/main/java/com/neverlucky/login/cosmetics/CosmeticCatalog.java')
// id, names, descriptions, rarity, both prices, origin and hero of each weapon of the server
const server = [...catalog.matchAll(/item\("(weapon_\w+)", CosmeticType\.HERO_WEAPON, "([^"]*)", "([^"]*)",\s*"([^"]*)",\s*"([^"]*)",\s*"(\w+)", (\d+), (\d+), Origin\.(\w+), Hero\.(\w+)\)/g)]
  .map(([, id, pt, en, aboutPt, aboutEn, rarity, brl, usd, origin, hero]) => ({ id, pt, en, aboutPt, aboutEn, rarity, brl, usd, origin, hero }))

const FAMILY = { WARRIOR: 'guerreiro', MAGE: 'mago', ARCHER: 'arqueiro', PRIESTESS: 'sacerdotisa', ENCHANTRESS: 'encantadora' }

test('every weapon of the server is drawn, for the same hero, with its name and its three lines', () => {
  assert.equal(server.length, 30)
  assert.deepEqual(server.map(w => w.id).sort(), [...WEAPON_IDS].sort())
  for (const weapon of server) {
    assert.equal(WEAPONS[weapon.id].of, FAMILY[weapon.hero], weapon.id)
    assert.ok(weapon.pt && weapon.en && weapon.aboutPt && weapon.aboutEn, weapon.id)
    for (const lang of ['pt', 'en']) {
      const lines = SHOP_TEXTS[lang].shop.weapon.fx[weapon.id]
      assert.ok(lines?.a && lines.b && lines.c, `${lang} ${weapon.id}`)
    }
  }
  // Two of each rarity for every hero
  for (const hero of Object.keys(FAMILY)) assert.deepEqual(server.filter(w => w.hero === hero).map(w => w.rarity).sort(), ['EPIC', 'EPIC', 'LEGENDARY', 'LEGENDARY', 'MYTHIC', 'MYTHIC'], hero)
})

test('each weapon is sold at the price of its rarity, and one with no price would say so', () => {
  const PRICE = { EPIC: '490', LEGENDARY: '790', MYTHIC: '990' }
  for (const weapon of server) assert.deepEqual([weapon.brl, weapon.usd, weapon.origin], [PRICE[weapon.rarity], PRICE[weapon.rarity], 'SHOP'], weapon.id)
  assert.ok(SHOP_TEXTS.pt.shop.priceUnset && SHOP_TEXTS.en.shop.priceUnset)
  assert.ok(read('../src/screens/ShopPage.jsx').includes("t('shop.priceUnset')"))
})

test('the mythic rarity has its texts and its looks', () => {
  for (const lang of ['pt', 'en']) {
    const { shop } = SHOP_TEXTS[lang]
    assert.ok(shop.rarity.MYTHIC && shop.peek.rim.MYTHIC && shop.type.HERO_WEAPON && shop.weapon.replaces, lang)
  }
  const css = read('../src/styles/cosmetics.css') + read('../src/styles/cosmetic-fx.css')
  for (const rule of ['.shop-item.rarity-mythic', '.skin-peek.rarity-mythic', '.rarity-fx[data-rarity-fx="MYTHIC"]']) assert.ok(css.includes(rule), rule)
  assert.ok(read('../src/components/CosmeticFX.jsx').includes('MYTHIC: ['))
  assert.ok(read('../src/components/SpellFX.js').includes('MYTHIC: 1.7'))
})

test('the weapon is part of what a hero wears and of what a deck keeps', () => {
  assert.equal(TYPE_ORDER.indexOf('HERO_WEAPON'), TYPE_ORDER.indexOf('HERO_SKIN') + 1)
  const equipped = { 'HERO_WEAPON:ARCHER': 'weapon_arqueiro_aurora' }
  assert.equal(lookOf(equipped, 'ARCHER').weapon, 'weapon_arqueiro_aurora')
  assert.equal(lookOf(equipped, 'MAGE').weapon, null)
  // deckLook.js imports the API, which node cannot load alone: read as text
  assert.ok(read('../src/utils/deckLook.js').includes('[`HERO_SKIN:${heroId}`, `HERO_WEAPON:${heroId}`, ...LOOK_TYPES]'))
  // The hero's own weapon is saved out loud: silence is a deck from before the giant ones (PresetService.wear)
  assert.ok(read('../src/utils/deckLook.js').includes("items[place] || place.startsWith('HERO_WEAPON:')"))
})
