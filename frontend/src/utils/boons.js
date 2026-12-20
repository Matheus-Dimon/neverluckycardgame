/*
 * What a run of the Dungeon gains on the way down, besides cards: the improvements, one after each
 * floor, and the relics, one every RELIC_FLOOR floors. They add to the same numbers as the talents
 * (talents.js), and to a few of their own:
 *   startMana: mana the match begins with · openingCards: more cards in the first hand ·
 *   firstAid: more of the lost life healed after each floor · bigAtk, bigHp: units of BIG mana or
 *   more · smallAtk, smallHp: units of SMALL mana or less · bigDiscount: what the big ones cost less.
 * What is offered on each floor never depends on luck: see boonOffers.
 */
export const BIG = 7
export const SMALL = 2
export const RELIC_FLOOR = 5

/* kind: hero, units or tactics (one of each is offered) or relic. max: how many times it can be taken. */
const boon = (id, kind, icon, max, gives, name, text) => ({ id, kind, icon, max, gives, name, text })
export const BOONS = [
  boon('life', 'hero', 'heart', 9, { heroHp: 6 }, 'Sangue de Titã', 'Seu herói ganha +6 de vida máxima'),
  boon('plate', 'hero', 'shield', 5, { armor: 4 }, 'Couraça Negra', 'Seu herói começa cada andar com +4 de armadura'),
  boon('fist', 'hero', 'fist', 3, { powerDamage: 1 }, 'Punho do Carrasco', 'Seus poderes causam +1 de dano a cada alvo'),
  boon('salve', 'hero', 'cross', 3, { firstAid: 0.15 }, 'Cauterizar', 'Cura mais 15% da vida perdida depois de cada andar'),

  boon('blades', 'units', 'swords', 4, { unitAtk: 1 }, 'Lâminas Serrilhadas', 'Suas unidades que atacam entram com +1 de ataque'),
  boon('hides', 'units', 'ward', 4, { unitHp: 1 }, 'Couro de Besta', 'Suas unidades entram com +1 de vida'),
  boon('vanguard', 'units', 'sword', 3, { meleeAtk: 1, meleeHp: 1 }, 'Vanguarda Jurada', 'Suas unidades corpo a corpo entram com +1/+1'),
  boon('arrows', 'units', 'bow', 3, { rangedAtk: 2 }, 'Pontas de Osso', 'Seus arqueiros entram com +2 de ataque'),
  boon('colossi', 'units', 'helm', 3, { bigAtk: 2, bigHp: 2 }, 'Estirpe de Colossos', 'Suas unidades de custo 7 ou mais entram com +2/+2'),
  boon('horde', 'units', 'chevrons', 3, { smallAtk: 1, smallHp: 1 }, 'Fúria da Horda', 'Suas unidades de custo 2 ou menos entram com +1/+1'),
  boon('grace', 'units', 'chalice', 3, { healBonus: 2 }, 'Cálice Profano', 'Seus clérigos curam +2'),

  boon('mana', 'tactics', 'mana', 4, { startMana: 1 }, 'Veia de Mana', 'Você começa cada andar com +1 de mana'),
  boon('hand', 'tactics', 'cards', 3, { openingCards: 1 }, 'Presságio', 'Sua mão inicial tem +1 carta'),
  boon('spell', 'tactics', 'rune', 3, { spellDamage: 1 }, 'Runa Sangrenta', 'Suas magias causam +1 de dano'),
  boon('pact', 'tactics', 'coins', 2, { bigDiscount: 1 }, 'Pacto dos Gigantes', 'Suas unidades de custo 7 ou mais custam 1 a menos'),

  boon('crown', 'relic', 'crown', 1, { startMana: 2 }, 'Coroa do Abismo', 'Você começa cada andar com +2 de mana'),
  boon('banner', 'relic', 'flag', 1, { unitAtk: 1, unitHp: 2 }, 'Estandarte dos Caídos', 'Suas unidades entram com +1/+2'),
  boon('stone', 'relic', 'heart', 1, { heroHp: 15, armor: 5 }, 'Coração de Pedra', 'Seu herói ganha +15 de vida máxima e começa cada andar com +5 de armadura'),
  boon('tome', 'relic', 'book', 1, { spellDamage: 2, openingCards: 1 }, 'Grimório Proibido', 'Suas magias causam +2 de dano, e sua mão inicial tem +1 carta'),
  boon('axe', 'relic', 'skull', 1, { powerDamage: 2 }, 'Machado do Algoz', 'Seus poderes causam +2 de dano a cada alvo'),
  boon('throne', 'relic', 'tomb', 1, { bigAtk: 3, bigHp: 3, bigDiscount: 1 }, 'Trono de Ossos', 'Suas unidades de custo 7 ou mais entram com +3/+3 e custam 1 a menos'),
]
export const boonOf = (id) => BOONS.find(b => b.id === id) || null

/** How many times the run has each one: { mana: 2, ... }. */
export const boonCount = (boons, id) => (boons || []).filter(b => b === id).length

/** What they add up to, by kind of number. */
export function boonStats(boons) {
  const stats = {}
  for (const id of boons || []) {
    for (const [kind, amount] of Object.entries(boonOf(id)?.gives || {})) stats[kind] = (stats[kind] || 0) + amount
  }
  return stats
}

/** The talents' numbers with the run's on top. */
export function withBoons(talents, boons) {
  const all = { ...talents }
  for (const [kind, amount] of Object.entries(boonStats(boons))) all[kind] = (all[kind] || 0) + amount
  return all
}

/**
 * The three improvements offered after a floor: one for the hero, one for the units, one of tactics,
 * taking turns in the order of the list; every RELIC_FLOOR floors, three relics. The ones already at
 * their most are left out, so two runs that chose the same are always offered the same.
 */
export function boonOffers(floor, boons) {
  const open = (kind) => BOONS.filter(b => b.kind === kind && boonCount(boons, b.id) < b.max)
  if (floor % RELIC_FLOOR === 0) {
    const relics = open('relic'), from = floor / RELIC_FLOOR - 1
    if (relics.length) return [0, 1, 2].slice(0, relics.length).map(i => relics[(from + i) % relics.length].id)
  }
  const offers = ['hero', 'units', 'tactics'].flatMap(kind => {
    const list = open(kind)
    return list.length ? [list[(floor - 1) % list.length].id] : []
  })
  // A kind with nothing left to give: another of the rest
  for (const b of BOONS) {
    if (offers.length >= 3) break
    if (b.kind !== 'relic' && boonCount(boons, b.id) < b.max && !offers.includes(b.id)) offers.push(b.id)
  }
  return offers
}
