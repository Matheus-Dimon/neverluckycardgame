/* What a player wears and what an item costs: no React, no server, so node --test reads it. */

// No CARD_BACK: card backs left the game (no card is ever seen face down)
export const TYPE_ORDER = ['CARD_FRAME', 'HERO_SKIN', 'HERO_WEAPON', 'BOARD', 'TITLE', 'BADGE', 'VICTORY_ANIMATION', 'EMOTE', 'DECK_SLOTS']

export const itemOf = (catalog, id) => catalog.find(item => item.id === id)

/*
 * The skins that have a portrait of their own (drawn in scripts/pixel-art/heroes.mjs); the others
 * are the hero's portrait in another palette (styles/cosmetics.css).
 */
export const SKIN_PORTRAIT = {
  skin_guerreiro_solar: 'guerreiro-solar',
  skin_mago_astral: 'mago-astral',
  skin_mago_sombra: 'mago-sombra',
  skin_arqueiro_esmeralda: 'arqueiro-esmeralda',
  skin_sacerdotisa_rosas: 'sacerdotisa-rosas',
  skin_sacerdotisa_mares: 'sacerdotisa-mares',
  skin_sacerdotisa_cinzas: 'sacerdotisa-cinzas',
  skin_encantadora_baile: 'encantadora-baile',
  skin_encantadora_aurora: 'encantadora-aurora',
  skin_encantadora_cinzas: 'encantadora-cinzas',
}
/** The portrait to draw: the skin's, if it has one, or the hero's own. */
export const skinPortrait = (skin, portrait) => (portrait && SKIN_PORTRAIT[skin]) || portrait

/*
 * The matching sets: what belongs together wears the same colours, starting with its name
 * (styles/sets.css). The first ten are sold together in the shop (ProductCatalog.SETS in the
 * server); the ash comes with the pass and the lantern with supporting the game.
 */
export const PALETTES = {
  solar: ['skin_guerreiro_solar', 'frame_solar', 'board_solar'],
  astral: ['skin_mago_astral', 'frame_astral', 'board_astral'],
  esmeralda: ['skin_arqueiro_esmeralda', 'frame_esmeralda', 'board_esmeralda'],
  inverno: ['skin_guerreiro_inverno', 'frame_inverno', 'board_cripta'],
  sombras: ['skin_mago_sombra', 'frame_obsidiana', 'board_sombras'],
  ouro: ['skin_arqueiro_ouro', 'frame_bronze', 'board_tesouro'],
  rosas: ['skin_sacerdotisa_rosas', 'frame_rosas', 'board_rosas'],
  mares: ['skin_sacerdotisa_mares', 'frame_mares', 'board_mares'],
  baile: ['skin_encantadora_baile', 'frame_baile', 'board_baile'],
  aurora: ['skin_encantadora_aurora', 'frame_aurora', 'board_aurora'],
  cinzas: [
    'skin_guerreiro_cinzas', 'skin_mago_cinzas', 'skin_arqueiro_cinzas', 'skin_sacerdotisa_cinzas', 'skin_encantadora_cinzas', 'frame_cinzas', 'frame_coroa_cinzas', 'board_salao_cinzas',
    'title_cinzas', 'title_aticador', 'title_mestre_cinzas', 'badge_cinzas', 'badge_passe_cinzas',
  ],
  lanterna: ['title_lanterna', 'frame_lanterna', 'board_lanterna'],
}
const PALETTE_OF = Object.fromEntries(Object.entries(PALETTES).flatMap(([palette, ids]) => ids.map(id => [id, palette])))
/** The colours of an item's name, or null when it belongs to no set. */
export const paletteOf = (id) => PALETTE_OF[id] || null
/** The palette of a set sold in the shop: 'set_solar' gives 'solar'. */
export const paletteOfSet = (productId) => String(productId || '').replace(/^set_/, '')

/** What a player wears, by place, for the hero they play with. */
export const lookOf = (equipped = {}, heroId) => ({
  frame: equipped.CARD_FRAME || null,
  board: equipped.BOARD || null,
  skin: (heroId && equipped[`HERO_SKIN:${heroId}`]) || null,
  weapon: (heroId && equipped[`HERO_WEAPON:${heroId}`]) || null,
  title: equipped.TITLE || null,
  badge: equipped.BADGE || null,
})

/** The same price in every language, in reais: it is what the Pix charges. */
export const formatPrice = (item) =>
  new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(item.priceBrlCents / 100)
