import { PASSIVES, dressRival } from './challenge.js'

/*
 * The rivals of the Story mode, one per chapter (what they say is in storyScenes.js).
 *
 * All their powers are games of chance and, since the world is against the Neverluckys, they always
 * come out with the best possible result. `luck` is what the board shows before each of them:
 * kind (see LuckOverlay), the odds and what came out.
 */

const luck = (kind, odds, result) => ({ kind, odds, result })

// art: a drawing of icones.png
const STORY_POWERS = {
  coin: {
    id: 'luck_coin', name: 'Moeda do Barqueiro', art: 'moeda', cost: 2, effect: 'damage', amount: 3, requiresTarget: true,
    description: 'Cara: 3 de dano a um alvo. Coroa: nada. Sempre cai cara.',
    luck: luck('coin', '1 chance em 2', 'CARA!'),
  },
  granny: {
    id: 'luck_granny', name: 'Moeda da Vovó', art: 'moedaOsso', cost: 1, effect: 'armor', amount: 3,
    description: 'Cara: 3 de armadura. Coroa: nada. A falecida nunca deixa cair coroa.',
    luck: luck('coin', '1 chance em 2', 'CARA DE NOVO!'),
  },
  d6: {
    id: 'luck_d6', name: 'Dado de Osso', art: 'dado', cost: 4, effect: 'damage', amount: 6, requiresTarget: true,
    description: 'Causa 1d6 de dano a um alvo. Só cai 6.',
    luck: luck('die', '1 chance em 6', 'SEIS!'),
  },
  window: {
    id: 'luck_window', name: 'Lugar na Carruagem', art: 'lanterna', cost: 1, effect: 'heal', amount: 4,
    description: 'Cura de 0 a 4 de vida. Sempre 4.',
    luck: luck('card', '1 lugar vago, longe do caixão', 'NA JANELA!'),
  },
  raffle: {
    id: 'luck_raffle', name: 'Tributo Sorteado', art: 'sorteio', cost: 3, effect: 'summon', unit: 'p2_010',
    description: 'Sorteia um nome da urna. Sempre sai o maior: o Cavaleiro do Breu.',
    luck: luck('ticket', '1 nome em 100', 'SORTEADO!'),
  },
  scratch: {
    id: 'luck_scratch', name: 'Sacola de Oferendas', art: 'sacola', cost: 2, effect: 'draw', amount: 2,
    description: 'Compra de 0 a 2 cartas. Sempre 2.',
    luck: luck('ticket', '1 chance em 20', 'CHEIA!'),
  },
  slots: {
    id: 'luck_slots', name: 'Três Caveiras', art: 'caveiras', cost: 4, effect: 'damage_all_enemies', amount: 2,
    description: 'Três caveiras iguais causam 2 de dano a todas as suas unidades. Só dá as três.',
    luck: luck('slots', '1 chance em 1.000', 'AS TRÊS!'),
  },
  tokens: {
    id: 'luck_tokens', name: 'Chuva de Moedas', art: 'moedas', cost: 0, effect: 'mana_boost', amount: 2,
    description: 'Ganha de 0 a 2 de mana neste turno. Sempre 2.',
    luck: luck('slots', '1 chance em 50', 'CHUVA DE MOEDAS!'),
  },
  guess: {
    id: 'luck_guess', name: 'O Terceiro Cálice', art: 'calice', cost: 3, effect: 'damage', amount: 5, requiresTarget: true,
    description: 'Um cálice em cinco causa 5 de dano a um alvo. É sempre o que ele escolhe.',
    luck: luck('card', '1 cálice em 5', 'O TERCEIRO!'),
  },
  annulled: {
    id: 'luck_annulled', name: 'Heresia Anulada', art: 'pergaminho', cost: 2, effect: 'buff_all', amount: 1,
    description: 'Se o processo tiver erro de escrita, +1/+1 a todas as unidades dele. Sempre tem.',
    luck: luck('card', '1 processo em 40', 'ANULADA!'),
  },
  death: {
    id: 'luck_death', name: 'Arcano XIII', art: 'morte', cost: 5, effect: 'destroy', requiresTarget: true,
    description: 'Se sair A Morte, destrói uma unidade sua. Sai sempre.',
    luck: luck('card', '1 carta em 22', 'A MORTE!'),
  },
  star: {
    id: 'luck_star', name: 'Arcano XVII', art: 'estrela', cost: 2, effect: 'heal', amount: 6,
    description: 'Se sair A Estrela, cura 6 de vida. Sai sempre.',
    luck: luck('card', '1 carta em 22', 'A ESTRELA!'),
  },
  black17: {
    id: 'luck_black', name: 'Roda do Carrasco', art: 'roda', cost: 4, effect: 'drain', amount: 5,
    description: 'Tira de 0 a 5 de vida do seu herói e fica com ela. Sempre 5.',
    luck: luck('wheel', '1 chance em 37', 'PRETO, 17!'),
  },
  allIn: {
    id: 'luck_all_in', name: 'Dobro ou Cabeça', art: 'aposta', cost: 1, effect: 'mana_boost', amount: 4,
    description: 'Aposta 1 de mana: ganha 4 ou perde a cabeça. Nunca perde.',
    luck: luck('wheel', '1 chance em 2', 'DOBROU!'),
  },
  clover: {
    id: 'luck_clover', name: 'Trevo Negro', art: 'trevo', cost: 4, effect: 'buff_all', amount: 2,
    description: 'Se acharem um de quatro folhas, +2/+2 a todas as unidades deles. Sempre acham.',
    luck: luck('card', '1 trevo em 10.000', 'QUATRO FOLHAS!'),
  },
  twins: {
    id: 'luck_twins', name: 'Par Perfeito', art: 'dados', cost: 4, effect: 'summon', unit: 'p2_014',
    description: 'Se os dois tirarem o mesmo número, entra um Devorador Faminto. Sempre tiram.',
    luck: luck('die', '1 chance em 6', 'IGUAIS!'),
  },
  d10: {
    id: 'luck_d10', name: 'Golpe Perfeito', art: 'espada', cost: 6, effect: 'damage', amount: 10, requiresTarget: true,
    description: 'Causa de 1 a 10 de dano a um alvo. Só sai 10.',
    luck: luck('wheel', '1 chance em 10', 'DEZ!'),
  },
  topDeck: {
    id: 'luck_top_deck', name: 'Carta Perfeita', art: 'carta', cost: 2, effect: 'draw', amount: 2,
    description: 'Compra exatamente a carta que precisava. Duas vezes.',
    luck: luck('card', '1 carta em 52', 'PERFEITA!'),
  },
  lottery: {
    id: 'luck_lottery', name: 'Eclipse Dourado', art: 'eclipse', cost: 5, effect: 'damage_all_enemies', amount: 3,
    description: 'Se houver um eclipse neste exato instante, 3 de dano a todas as suas unidades. Há sempre.',
    luck: luck('wheel', '1 chance em 50 milhões', 'ECLIPSE!'),
  },
  d20: {
    id: 'luck_d20', name: 'Vinte Natural', art: 'vinte', cost: 8, effect: 'drain', amount: 8,
    description: 'Com um 20 no dado de vinte lados, tira 8 de vida do seu herói e fica com ela. Nunca caiu outro número.',
    luck: luck('die', '1 chance em 20', 'VINTE!'),
  },
}

/** Passives only they have. perTurn: what they gain at the start of each of their turns. */
export const LUCK_PASSIVES = [
  {
    id: 'luck_cards', name: 'Mão Quente', art: 'mao', perTurn: { cards: 1 },
    description: 'Compra 1 carta a mais por turno, e é sempre a certa',
  },
  {
    id: 'luck_shield', name: 'Protegido pelo Destino', art: 'olho', perTurn: { armor: 1 },
    description: 'Ganha 1 de armadura por turno',
  },
]
const [HOT_HAND, BLESSED] = LUCK_PASSIVES
const { VIGOR, FURY, CARDS, SNIPER } = PASSIVES

// The same fields as the Challenge rivals and, since 25 December 2026, the same changes: units with more
// life, more mana a turn and decks of 22 to 30 cards (they had 15). Some draw two a turn, those with Mão
// Quente by themselves. In exchange some lost a passive or a point of their units' attack, so that each
// chapter can still be won: the story has to reach its end. Measured that day with 200 matches a chapter
// (scripts/balance, the "strong" player with any setup): 56% of victories in the first, where new players
// begin, 16% in the third, 8% in the fifth and 2% in the last; before, 85%, 36%, 36% and 8%.
const CHAPTER_RIVALS = [
  { name: 'Téo, o Afortunado', portrait: 'teo', hp: 48, mana: 3, growth: 2, maxMana: 14, unitLife: 2, draw: 2, skill: 2, passives: [], powers: ['coin', 'granny'], deck: [1, 3, 4, 'p1_068', 2, 32, 5, 4, 6, 'p1_069', 9, 10, 1, 6, 11, 32, 13, 47, 76, 10, 19, 22] },
  { name: 'Duda dos Ossos', portrait: 'duda', hp: 48, mana: 3, growth: 2, maxMana: 14, unitLife: 2, draw: 2, skill: 2, passives: [], powers: ['d6', 'window'], deck: [1, 4, 51, 68, 'p1_070', 6, 4, 9, 6, 1, 10, 47, 13, 51, 6, 'p1_074', 62, 16, 32, 10, 19, 13, 27] },
  { name: 'Irmão Rafa', portrait: 'rafa', hp: 52, mana: 3, growth: 3, maxMana: 16, unitLife: 3, draw: 1, skill: 3, passives: [], powers: ['raffle', 'scratch'], deck: ['p1_068', 4, 2, 5, 32, 6, 6, 4, 51, 10, 6, 11, 13, 12, 16, 14, 'p1_075', 17, 10, 19, 'p1_075', 13, 22] },
  { name: 'Madre Sônia', portrait: 'sonia', hp: 56, mana: 2, growth: 3, maxMana: 16, unitLife: 3, draw: 1, skill: 3, talents: { unitAtk: 1 }, passives: [HOT_HAND], powers: ['slots', 'tokens'], deck: [4, 'p1_068', 32, 5, 6, 2, 12, 6, 11, 10, 35, 6, 13, 53, 13, 14, 16, 'p1_075', 17, 18, 10, 22, 'p1_077', 61] },
  { name: 'Inquisidor Acaso', portrait: 'acaso', hp: 60, mana: 3, growth: 3, maxMana: 18, unitLife: 4, draw: 2, skill: 3, passives: [SNIPER], powers: ['guess', 'annulled'], deck: [2, 5, 1, 50, 6, 5, 11, 33, 4, 10, 14, 60, 11, 13, 17, 34, 16, 54, 'p1_078', 'p1_076', 'p1_073', 23, 17, 28, 40] },
  { name: 'Fortuna, a Cega', portrait: 'fortuna', hp: 56, mana: 3, growth: 3, maxMana: 18, unitLife: 4, draw: 1, skill: 3, talents: { unitAtk: 1 }, passives: [HOT_HAND, BLESSED], powers: ['death', 'star'], deck: [4, 1, 5, 6, 42, 6, 11, 4, 10, 60, 13, 74, 12, 16, 76, 35, 19, 64, 22, 29, 20, 48, 37, 10, 79, 28] },
  { name: 'Barão da Roda', portrait: 'barao', hp: 64, mana: 3, growth: 3, maxMana: 20, unitLife: 5, draw: 1, skill: 3, talents: { unitAtk: 2, powerDamage: 1 }, passives: [VIGOR], powers: ['black17', 'allIn'], deck: [1, 4, 5, 6, 10, 'p1_071', 11, 43, 13, 13, 14, 61, 16, 19, 17, 72, 22, 8, 24, 36, 48, 75, 55, 37, 'p1_081', 27, 67] },
  { name: 'Gêmeos do Trevo', portrait: 'trevo', hp: 60, mana: 3, growth: 3, maxMana: 20, unitLife: 5, draw: 1, skill: 3, talents: { unitAtk: 1 }, passives: [HOT_HAND], powers: ['clover', 'twins'], deck: [4, 4, 5, 5, 6, 6, 10, 10, 11, 11, 'p1_071', 'p1_071', 16, 16, 17, 17, 'p1_074', 'p1_074', 22, 22, 34, 34, 14, 14, 19, 19, 25, 25] },
  { name: 'Sir Vitor, o Invicto', portrait: 'vitor', hp: 72, mana: 3, growth: 3, maxMana: 22, unitLife: 5, draw: 2, skill: 3, talents: { unitAtk: 1, powerDamage: 1 }, passives: [VIGOR, FURY, BLESSED], powers: ['d10', 'topDeck'], deck: [6, 4, 5, 10, 11, 6, 'p1_083', 13, 10, 14, 37, 16, 19, 17, 72, 10, 22, 55, 13, 25, 19, 'p1_079', 36, 'p1_078', 16, 'p1_081', 24, 27, 67] },
  { name: 'Rei Fortunato', portrait: 'fortunato', hp: 74, mana: 3, growth: 3, maxMana: 24, unitLife: 6, draw: 1, skill: 3, passives: [VIGOR, CARDS, BLESSED], powers: ['lottery', 'd20'], deck: [4, 5, 3, 6, 10, 32, 11, 'p1_072', 13, 14, 12, 10, 16, 47, 19, 17, 'p1_075', 22, 13, 75, 55, 'p1_079', 20, 25, 28, 39, 'p1_080', 27, 40, 'p1_082'] },
]

export const CHAPTERS = CHAPTER_RIVALS.length

/** The rival of a chapter, from 1 on; same shape as rivalOf in challenge.js. */
export const chapterRival = (chapter) => dressRival({ ...CHAPTER_RIVALS[chapter - 1], level: chapter }, STORY_POWERS)
