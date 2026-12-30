// The categories of the shop (src/utils/shopShelves.js, src/components/ShopShelves.jsx): all closed to begin with.
import assert from 'node:assert/strict'
import test from 'node:test'
import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { load } from './bundle.mjs'

globalThis.localStorage ||= { getItem: () => 'pt', setItem() {}, removeItem() {} }
const { SHELVES, shelvesOf, groupsOf, cheapest, TYPE_ORDER, ShopShelves, LanguageProvider, SHOP_TEXTS } = await load(`
export * from './utils/shopShelves.js'
export { TYPE_ORDER } from './utils/cosmeticLook.js'
export { default as ShopShelves } from './components/ShopShelves.jsx'
export { LanguageProvider } from './context/LanguageContext.jsx'
export { SHOP_TEXTS } from './utils/translationsShop.js'
`)
const item = (id, type, priceBrlCents, hero = null) => ({ id, type, hero, priceBrlCents, soldAlone: priceBrlCents > 0 })
const ITEMS = [item('w1', 'HERO_WEAPON', 990, 'MAGE'), item('w2', 'HERO_WEAPON', 490, 'WARRIOR'), item('w3', 'HERO_WEAPON', 790, 'WARRIOR'), item('t', 'TITLE', 0)]

test('every type of item has its category, with its name in both languages', () => {
  assert.deepEqual(SHELVES.map(([type]) => type).sort(), [...TYPE_ORDER].sort())
  for (const lang of ['pt', 'en']) for (const [type] of SHELVES) assert.ok(SHOP_TEXTS[lang].shop.type[type], `${lang} ${type}`)
})

test('a door tells how many there are, how many are yours and the least one costs; an empty category has no door', () => {
  const shelves = shelvesOf(ITEMS, ({ id }) => id === 'w2')
  assert.deepEqual(shelves.map(({ type, owned, from, items }) => [type, items.length, owned, from]), [['HERO_WEAPON', 3, 1, 790], ['TITLE', 1, 0, 0]])
  assert.deepEqual(groupsOf(shelves[0].items).map(({ hero, items }) => [hero.id, items.map(one => one.id)]), [['WARRIOR', ['w2', 'w3']], ['MAGE', ['w1']]])
  assert.equal(groupsOf([ITEMS[3]])[0].hero, null)
  assert.equal(cheapest([]), 0)
})

test('they all start closed, and what is behind a closed door is not made', () => {
  let made = 0
  const shelves = shelvesOf(ITEMS, () => false).map(({ type, icon, items, owned, from }) => ({ id: type, icon, title: type, count: items.length, owned, from, render: () => { made++; return createElement('p') } }))
  const html = renderToStaticMarkup(createElement(LanguageProvider, null, createElement(ShopShelves, { shelves })))
  assert.equal(html.match(/aria-expanded="false"/g).length, 2)
  assert.ok(!html.includes('aria-expanded="true"'))
  assert.equal(made, 0)
})
