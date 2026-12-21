import test from 'node:test'
import assert from 'node:assert/strict'
import { formatPrice, itemOf, lookOf } from '../src/utils/cosmeticLook.js'

const equipped = {
  CARD_BACK: 'back_brasa', // from before the backs left: never part of the look
  CARD_FRAME: 'frame_bronze',
  BOARD: 'board_forja',
  'HERO_SKIN:MAGE': 'skin_mago_sombra',
  TITLE: 'title_sem_sorte',
  BADGE: 'badge_fundador',
}

test('the look of a player has each slot, and the skin only of the hero played', () => {
  assert.deepEqual(lookOf(equipped, 'MAGE'), {
    frame: 'frame_bronze', board: 'board_forja',
    skin: 'skin_mago_sombra', title: 'title_sem_sorte', badge: 'badge_fundador',
  })
  assert.equal(lookOf(equipped, 'WARRIOR').skin, null)
})

test('nothing worn is the common look', () => {
  assert.deepEqual(lookOf(undefined, 'MAGE'), { frame: null, board: null, skin: null, title: null, badge: null })
})

test('the price is the one in reais, whatever the language', () => {
  assert.equal(formatPrice({ priceBrlCents: 1490, priceUsdCents: 1490 }).replace(/\s/g, ' '), 'R$ 14,90')
})

test('an item is found by its id', () => {
  const catalog = [{ id: 'a' }, { id: 'b' }]
  assert.equal(itemOf(catalog, 'b'), catalog[1])
  assert.equal(itemOf(catalog, 'c'), undefined)
})

test('the legendary skins have a portrait of their own; the others keep the hero portrait', async () => {
  const { skinPortrait } = await import('../src/utils/cosmeticLook.js')
  assert.equal(skinPortrait('skin_guerreiro_solar', 'guerreiro'), 'guerreiro-solar')
  assert.equal(skinPortrait('skin_mago_sombra', 'mago'), 'mago')
  assert.equal(skinPortrait(null, 'arqueiro'), 'arqueiro')
  assert.equal(skinPortrait('skin_mago_astral', undefined), undefined)
})

test('every set sold by the server has its palette, its name and its drawings', async () => {
  const { readFileSync } = await import('node:fs')
  const { PALETTES, paletteOf, paletteOfSet } = await import('../src/utils/cosmeticLook.js')
  const { SHOP_TEXTS } = await import('../src/utils/translationsShop.js')
  const read = (path) => readFileSync(new URL(path, import.meta.url), 'utf8').replace(/\r\n/g, '\n')
  const server = read('../../backend/src/main/java/com/neverlucky/login/payments/ProductCatalog.java')
  const names = read('../src/styles/sets.css'), looks = read('../src/styles/cosmetic-fx.css'), pieces = read('../src/components/CosmeticFX.jsx')
  const sold = [...server.matchAll(/sets\.put\("(set_\w+)", List\.of\(([^)]*)\)\)/g)]
  assert.equal(sold.length, 6)
  for (const [, id, list] of sold) {
    const items = [...list.matchAll(/"(\w+)"/g)].map(m => m[1])
    assert.deepEqual(PALETTES[paletteOfSet(id)], items, id)
    for (const item of items) {
      assert.equal(paletteOf(item), paletteOfSet(id))
      if (item.startsWith('frame_')) assert.ok(looks.includes(`[data-frame="${item}"] .nlc-frame {`), item)
      if (item.startsWith('board_')) assert.ok(looks.includes(`[data-board-fx="${item}"] .board-fx-base`) && pieces.includes(`${item}:`), item)
    }
    for (const lang of ['pt', 'en']) assert.ok(SHOP_TEXTS[lang].sets.names[id], `${lang} ${id}`)
  }
  for (const palette of Object.keys(PALETTES)) assert.ok(names.includes(`[data-palette="${palette}"]`), palette)
})
