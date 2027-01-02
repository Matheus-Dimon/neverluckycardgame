import test from 'node:test'
import assert from 'node:assert/strict'
import { load } from './bundle.mjs'
import { formatPrice, itemOf, lookOf } from '../src/utils/cosmeticLook.js'

const equipped = {
  CARD_BACK: 'back_brasa', // from before the backs left: never part of the look
  CARD_FRAME: 'frame_bronze',
  BOARD: 'board_forja',
  'HERO_SKIN:MAGE': 'skin_mago_sombra',
  'HERO_WEAPON:MAGE': 'weapon_mago_alma',
  TITLE: 'title_sem_sorte',
  BADGE: 'badge_fundador',
}

test('the look of a player has each slot, and the skin only of the hero played', () => {
  assert.deepEqual(lookOf(equipped, 'MAGE'), {
    frame: 'frame_bronze', board: 'board_forja',
    skin: 'skin_mago_sombra', weapon: 'weapon_mago_alma', title: 'title_sem_sorte', badge: 'badge_fundador',
  })
  assert.equal(lookOf(equipped, 'WARRIOR').skin, null)
  assert.equal(lookOf(equipped, 'WARRIOR').weapon, null)
})

test('nothing worn is the common look', () => {
  assert.deepEqual(lookOf(undefined, 'MAGE'), { frame: null, board: null, skin: null, weapon: null, title: null, badge: null })
})

test('the price is the one in reais, whatever the language', () => {
  assert.equal(formatPrice({ priceBrlCents: 1490, priceUsdCents: 1490 }).replace(/\s/g, ' '), 'R$ 14,90')
})

test('an item is found by its id', () => {
  const catalog = [{ id: 'a' }, { id: 'b' }]
  assert.equal(itemOf(catalog, 'b'), catalog[1])
  assert.equal(itemOf(catalog, 'c'), undefined)
})

test('the skins drawn apart have a portrait of their own; the others keep the hero portrait', async () => {
  const { skinPortrait } = await import('../src/utils/cosmeticLook.js')
  assert.equal(skinPortrait('skin_guerreiro_solar', 'guerreiro'), 'guerreiro-solar')
  assert.equal(skinPortrait('skin_mago_sombra', 'mago'), 'mago-sombra')
  assert.equal(skinPortrait('skin_mago_cinzas', 'mago'), 'mago')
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
  assert.equal(sold.length, 10)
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

test('every title of the catalog has a plaque of its own, with its own emblem', async () => {
  const { readFileSync } = await import('node:fs')
  const read = (path) => readFileSync(new URL(path, import.meta.url), 'utf8')
  const titles = [...read('../../backend/src/main/java/com/neverlucky/login/cosmetics/CosmeticCatalog.java').matchAll(/item\("(title_\w+)"/g)].map(m => m[1])
  const css = read('../src/styles/titles.css')
  const emblems = titles.map(id => new RegExp(`\\[data-title="${id}"\\] \\.title-plate::(?:before|after)[^}]*?assets/cosmetics/(title-\\w+\\.svg)`).exec(css)?.[1])
  assert.equal(titles.length, 6)
  assert.ok(emblems.every(Boolean), String(emblems))
  assert.equal(new Set(emblems).size, titles.length)
})

test('the frames and boards that looked alike have a drawing each, and every drawing exists', async () => {
  const { existsSync, readFileSync } = await import('node:fs')
  const css = readFileSync(new URL('../src/styles/cosmetic-fx.css', import.meta.url), 'utf8')
  const drawings = ['ferro_velho', 'cinzas', 'coroa_cinzas', 'inverno', 'astral', 'esmeralda', 'rosas', 'baile', 'mares', 'aurora']
    .map(f => new RegExp(`\\[data-frame="frame_${f}"\\] \\.nlc-frame::after \\{\\s*--drawing: url\\('([^']+)'`).exec(css)?.[1])
  assert.ok(drawings.every(Boolean), String(drawings))
  assert.equal(new Set(drawings).size, drawings.length)
  for (const [, file] of css.matchAll(/url\('(\.\.\/assets\/[^']+)'\)/g)) assert.ok(existsSync(new URL(`../src/styles/${file}`, import.meta.url)), file)
})

test('the clothes of the last visit go on before the server answers, and only on whose they are', async () => {
  const kept = new Map([['authToken', 'x']]), answers = []
  const before = { localStorage: globalThis.localStorage, fetch: globalThis.fetch }
  globalThis.localStorage = { getItem: k => kept.get(k) ?? null, setItem: (k, v) => kept.set(k, String(v)), removeItem: k => kept.delete(k) }
  globalThis.fetch = () => new Promise(done => answers.push(equipped => done(new Response(JSON.stringify({ owned: [], equipped }), { headers: { 'Content-Type': 'application/json' } }))))
  const settle = () => new Promise(done => setTimeout(done, 5))
  try {
    const { cosmetics } = await load(`export { cosmetics } from './utils/cosmetics.js'`)
    cosmetics.greet('ana')
    assert.deepEqual(cosmetics.get().equipped, {}, 'the first time there is nothing to remember')
    const waiting = cosmetics.dressed()
    assert.equal(answers.length, 1, 'the menu waits for the answer already on its way')
    answers[0]({ 'HERO_SKIN:MAGE': 'skin_mago_sombra' })
    await waiting
    assert.equal(JSON.parse(kept.get('neverlucky.worn')).of, 'ana')

    // The same page, as on a new visit: nothing from the server yet
    const again = JSON.stringify({ of: 'ana', equipped: { 'HERO_SKIN:MAGE': 'skin_mago_sombra' } })
    cosmetics.forget()
    assert.equal(kept.has('neverlucky.worn'), false, 'who leaves takes their clothes')
    kept.set('neverlucky.worn', again)
    cosmetics.greet('ana')
    assert.deepEqual([cosmetics.get().equipped['HERO_SKIN:MAGE'], cosmetics.get().known], ['skin_mago_sombra', true])

    // Another account on the same device, and an answer that comes late for the first
    cosmetics.forget()
    kept.set('neverlucky.worn', again)
    cosmetics.greet('bia')
    answers[1]({ 'HERO_SKIN:MAGE': 'skin_mago_astral' })
    await settle()
    assert.deepEqual(cosmetics.get().equipped, {})
  } finally {
    answers.forEach(answer => answer({})) // nobody is left waiting
    await settle()
    Object.assign(globalThis, before)
  }
})
