import test from 'node:test'
import assert from 'node:assert/strict'
import { formatPrice, itemOf, lookOf, regionCurrency } from '../src/utils/cosmeticLook.js'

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

test('prices in reais in Portuguese or from Brazil, in dollars otherwise', () => {
  assert.equal(regionCurrency('pt', 'en-US'), 'BRL')
  assert.equal(regionCurrency('en', 'pt-BR'), 'BRL')
  assert.equal(regionCurrency('en', 'en-GB'), 'USD')

  const item = { priceBrlCents: 1490, priceUsdCents: 299 }
  assert.equal(formatPrice(item, 'BRL').replace(/\s/g, ' '), 'R$ 14,90')
  assert.equal(formatPrice(item, 'USD'), '$2.99')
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
