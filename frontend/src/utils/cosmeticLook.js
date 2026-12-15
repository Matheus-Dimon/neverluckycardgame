/* What a player wears and what an item costs: no React, no server, so node --test reads it. */

export const TYPE_ORDER = ['CARD_BACK', 'CARD_FRAME', 'HERO_SKIN', 'BOARD', 'TITLE', 'BADGE', 'VICTORY_ANIMATION', 'EMOTE']

export const itemOf = (catalog, id) => catalog.find(item => item.id === id)

/** What a player wears, by place, for the hero they play with. */
export const lookOf = (equipped = {}, heroId) => ({
  back: equipped.CARD_BACK || null,
  frame: equipped.CARD_FRAME || null,
  board: equipped.BOARD || null,
  skin: (heroId && equipped[`HERO_SKIN:${heroId}`]) || null,
  title: equipped.TITLE || null,
  badge: equipped.BADGE || null,
})

/** Reais for whoever plays in Portuguese or from Brazil; dollars for everyone else. */
export const regionCurrency = (language, browserLanguage = globalThis.navigator?.language || '') =>
  language === 'pt' || /^pt-BR$/i.test(browserLanguage) ? 'BRL' : 'USD'

export const formatPrice = (item, currency) => {
  const cents = currency === 'BRL' ? item.priceBrlCents : item.priceUsdCents
  return new Intl.NumberFormat(currency === 'BRL' ? 'pt-BR' : 'en-US', { style: 'currency', currency }).format(cents / 100)
}
