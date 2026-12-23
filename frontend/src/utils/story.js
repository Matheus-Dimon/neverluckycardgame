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
const { VIGOR, FURY, CARDS, ARMOR, CHARGE, SNIPER, DIVINE } = PASSIVES

// The same fields as the Challenge rivals, but each of them can be beaten by whoever plays with
// care: the story has to reach its end. Last measured on 21 December 2026 (scripts/balance): with any
// setup, from nearly always in the first five chapters to more than half of the times in the last.
const CHAPTER_RIVALS = [
  { name: 'Téo, o Afortunado', portrait: 'teo', hp: 48, mana: 3, growth: 1, maxMana: 10, skill: 2, talents: { unitAtk: 1, unitHp: 1 }, passives: [], powers: ['coin', 'granny'], deck: [1, 4, 1, 2, 6, 4, 6, 5, 6, 10, 6, 13, 11, 16, 19] },
  { name: 'Duda dos Ossos', portrait: 'duda', hp: 48, mana: 3, growth: 1, maxMana: 10, skill: 2, talents: { unitAtk: 1, unitHp: 1 }, passives: [CHARGE], powers: ['d6', 'window'], deck: [1, 4, 5, 2, 6, 4, 6, 6, 10, 11, 13, 6, 14, 16, 19] },
  { name: 'Irmão Rafa', portrait: 'rafa', hp: 52, mana: 3, growth: 2, maxMana: 12, skill: 3, talents: { unitAtk: 1, unitHp: 1 }, passives: [VIGOR], powers: ['raffle', 'scratch'], deck: [1, 4, 2, 5, 6, 6, 4, 10, 6, 11, 13, 16, 14, 17, 19] },
  { name: 'Madre Sônia', portrait: 'sonia', hp: 56, mana: 2, growth: 2, maxMana: 12, skill: 3, talents: { unitAtk: 1, unitHp: 2 }, passives: [HOT_HAND], powers: ['slots', 'tokens'], deck: [4, 1, 5, 6, 2, 6, 11, 10, 6, 13, 13, 14, 16, 17, 22] },
  { name: 'Inquisidor Acaso', portrait: 'acaso', hp: 60, mana: 3, growth: 2, maxMana: 12, skill: 3, talents: { unitAtk: 1, unitHp: 2 }, passives: [VIGOR, SNIPER], powers: ['guess', 'annulled'], deck: [2, 5, 1, 6, 5, 11, 4, 10, 14, 11, 13, 17, 16, 20, 23] },
  { name: 'Fortuna, a Cega', portrait: 'fortuna', hp: 56, mana: 3, growth: 2, maxMana: 14, skill: 3, talents: { unitAtk: 1, unitHp: 2 }, passives: [VIGOR, HOT_HAND, BLESSED], powers: ['death', 'star'], deck: [4, 1, 5, 6, 6, 11, 4, 10, 13, 14, 12, 16, 17, 19, 22] },
  { name: 'Barão da Roda', portrait: 'barao', hp: 64, mana: 3, growth: 2, maxMana: 14, skill: 3, talents: { unitAtk: 2, unitHp: 2, powerDamage: 1 }, passives: [VIGOR], powers: ['black17', 'allIn'], deck: [1, 4, 5, 6, 10, 6, 11, 13, 13, 14, 16, 19, 17, 22, 24] },
  { name: 'Gêmeos do Trevo', portrait: 'trevo', hp: 60, mana: 3, growth: 2, maxMana: 14, skill: 3, talents: { unitAtk: 1, unitHp: 2 }, passives: [VIGOR, HOT_HAND], powers: ['clover', 'twins'], deck: [4, 4, 5, 5, 6, 6, 10, 10, 11, 11, 16, 16, 17, 17, 22] },
  { name: 'Sir Vitor, o Invicto', portrait: 'vitor', hp: 72, mana: 3, growth: 2, maxMana: 16, skill: 3, talents: { unitAtk: 2, unitHp: 2, powerDamage: 1 }, passives: [VIGOR, FURY, BLESSED], powers: ['d10', 'topDeck'], deck: [6, 4, 5, 10, 11, 6, 13, 13, 14, 16, 19, 17, 22, 25, 27] },
  { name: 'Rei Fortunato', portrait: 'fortunato', hp: 74, mana: 3, growth: 2, maxMana: 16, skill: 3, talents: { unitAtk: 2, unitHp: 2, powerDamage: 1 }, passives: [VIGOR, FURY, CARDS, BLESSED, DIVINE], powers: ['lottery', 'd20'], deck: [6, 5, 10, 4, 11, 13, 13, 14, 16, 19, 17, 22, 23, 25, 27] },
]

export const CHAPTERS = CHAPTER_RIVALS.length

/** The rival of a chapter, from 1 on; same shape as rivalOf in challenge.js. */
export const chapterRival = (chapter) => dressRival({ ...CHAPTER_RIVALS[chapter - 1], level: chapter }, STORY_POWERS)
