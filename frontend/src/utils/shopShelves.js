import { HEROES } from './constants.js'

/* The order of the categories of the shop, with the icon on the door of each. No React: node --test reads it. */
export const SHELVES = [
  ['HERO_SKIN', 'helm'], ['HERO_WEAPON', 'swords'], ['CARD_FRAME', 'cards'], ['BOARD', 'gate'], ['VICTORY_ANIMATION', 'crown'],
  ['EMOTE', 'mask'], ['TITLE', 'scroll'], ['BADGE', 'medal'], ['DECK_SLOTS', 'chest'],
]

/** The items of a category in the groups they are shown in: hero by hero when they are a hero's. */
export function groupsOf(items) {
  if (!items.some(item => item.hero)) return [{ hero: null, items }]
  return HEROES.map(hero => ({ hero, items: items.filter(item => item.hero === hero.id) })).filter(group => group.items.length)
}

/** The least that something not yet owned costs there, in cents; 0: nothing to buy. */
export const cheapest = (items) => {
  const prices = items.map(item => item.priceBrlCents).filter(price => price > 0)
  return prices.length ? Math.min(...prices) : 0
}

/** The categories with something in them: { type, icon, items, owned, from }. */
export const shelvesOf = (items, isMine) => SHELVES.map(([type, icon]) => {
  const all = items.filter(item => item.type === type)
  return { type, icon, items: all, owned: all.filter(isMine).length, from: cheapest(all.filter(item => item.soldAlone && !isMine(item))) }
}).filter(shelf => shelf.items.length)
