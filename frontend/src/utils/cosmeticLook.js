/* What a player wears and what an item costs: no React, no server, so node --test reads it. */

// No CARD_BACK: card backs left the game (no card is ever seen face down)
export const TYPE_ORDER = ['CARD_FRAME', 'HERO_SKIN', 'BOARD', 'TITLE', 'BADGE', 'VICTORY_ANIMATION', 'EMOTE']

export const itemOf = (catalog, id) => catalog.find(item => item.id === id)

/*
 * The skins that have a portrait of their own (drawn in scripts/pixel-art/heroes.mjs); the others
 * are the hero's portrait in another palette (styles/cosmetics.css).
 */
export const SKIN_PORTRAIT = {
  skin_guerreiro_solar: 'guerreiro-solar',
  skin_mago_astral: 'mago-astral',
  skin_arqueiro_esmeralda: 'arqueiro-esmeralda',
}
/** The portrait to draw: the skin's, if it has one, or the hero's own. */
export const skinPortrait = (skin, portrait) => (portrait && SKIN_PORTRAIT[skin]) || portrait

/** What a player wears, by place, for the hero they play with. */
export const lookOf = (equipped = {}, heroId) => ({
  frame: equipped.CARD_FRAME || null,
  board: equipped.BOARD || null,
  skin: (heroId && equipped[`HERO_SKIN:${heroId}`]) || null,
  title: equipped.TITLE || null,
  badge: equipped.BADGE || null,
})

/** The same price in every language, in reais: it is what the Pix charges. */
export const formatPrice = (item) =>
  new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(item.priceBrlCents / 100)
