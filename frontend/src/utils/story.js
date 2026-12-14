import { PASSIVES, dressRival } from './challenge.js'

/*
 * The rivals of the Story mode, one per chapter (what they say is in storyScenes.js).
 *
 * All their powers are games of chance and, since the world is against the Neverluckys, they always
 * come out with the best possible result. `luck` is what the board shows before each of them:
 * kind (see LuckOverlay), the odds, what came out and the face of the coin, card, wheel...
 */

const luck = (kind, odds, result, face) => ({ kind, odds, result, face })

const STORY_POWERS = {
  coin: {
    id: 'luck_coin', name: 'Cara ou Coroa', icon: '📀', cost: 2, effect: 'damage', amount: 3, requiresTarget: true,
    description: 'Cara: 3 de dano a um alvo. Coroa: nada. Sempre cai cara.',
    luck: luck('coin', '1 chance em 2', 'CARA!', '👑'),
  },
  granny: {
    id: 'luck_granny', name: 'Moeda da Vovó', icon: '👵', cost: 1, effect: 'armor', amount: 3,
    description: 'Cara: 3 de armadura. Coroa: nada. Adivinhe o que cai.',
    luck: luck('coin', '1 chance em 2', 'CARA DE NOVO!', '👵'),
  },
  d6: {
    id: 'luck_d6', name: 'Dado da Duda', icon: '🎲', cost: 4, effect: 'damage', amount: 6, requiresTarget: true,
    description: 'Causa 1d6 de dano a um alvo. Só cai 6.',
    luck: luck('die', '1 chance em 6', 'SEIS!', 6),
  },
  window: {
    id: 'luck_window', name: 'Lugar na Janela', icon: '🚌', cost: 1, effect: 'heal', amount: 4,
    description: 'Cura de 0 a 4 de vida. Sempre 4.',
    luck: luck('card', '1 lugar vago no ônibus', 'NA JANELA!', '🌄'),
  },
  raffle: {
    id: 'luck_raffle', name: 'Número Premiado', icon: '🎟️', cost: 3, effect: 'summon', unit: 'p2_010',
    description: 'Sorteia um prêmio. Sempre sai o maior: um Cavaleiro das Trevas.',
    luck: luck('ticket', '1 chance em 100', 'BILHETE PREMIADO!', 'Nº 100'),
  },
  scratch: {
    id: 'luck_scratch', name: 'Raspadinha', icon: '🎫', cost: 2, effect: 'draw', amount: 2,
    description: 'Compra de 0 a 2 cartas. Sempre 2.',
    luck: luck('ticket', '1 chance em 20', 'PREMIADA!', '⭐⭐⭐'),
  },
  slots: {
    id: 'luck_slots', name: 'Caça-Níquel', icon: '🎰', cost: 4, effect: 'damage_all_enemies', amount: 3,
    description: 'Três setes causam 3 de dano a todas as suas unidades. Só dá 7-7-7.',
    luck: luck('slots', '1 chance em 1.000', 'JACKPOT!', '7️⃣'),
  },
  tokens: {
    id: 'luck_tokens', name: 'Chuva de Fichas', icon: '🍒', cost: 0, effect: 'mana_boost', amount: 2,
    description: 'Ganha de 0 a 2 de mana neste turno. Sempre 2.',
    luck: luck('slots', '1 chance em 50', 'CHUVA DE FICHAS!', '🍒'),
  },
  guess: {
    id: 'luck_guess', name: 'Chute na Letra C', icon: '✏️', cost: 3, effect: 'damage', amount: 5, requiresTarget: true,
    description: 'Uma alternativa em cinco causa 5 de dano a um alvo. É sempre a que ele chuta.',
    luck: luck('card', '1 chance em 5', 'LETRA C!', 'C'),
  },
  annulled: {
    id: 'luck_annulled', name: 'Questão Anulada', icon: '📝', cost: 2, effect: 'buff_all', amount: 1,
    description: 'Se a questão for anulada, +1/+1 a todas as unidades dele. Sempre é.',
    luck: luck('card', '1 chance em 40', 'ANULADA!', '📝'),
  },
  death: {
    id: 'luck_death', name: 'Arcano XIII', icon: '☠️', cost: 5, effect: 'destroy', requiresTarget: true,
    description: 'Se sair A Morte, destrói uma unidade sua. Sai sempre.',
    luck: luck('card', '1 carta em 22', 'A MORTE!', '☠️'),
  },
  star: {
    id: 'luck_star', name: 'Arcano XVII', icon: '🌟', cost: 2, effect: 'heal', amount: 6,
    description: 'Se sair A Estrela, cura 6 de vida. Sai sempre.',
    luck: luck('card', '1 carta em 22', 'A ESTRELA!', '🌟'),
  },
  black17: {
    id: 'luck_black', name: 'Tudo no Preto', icon: '⚫', cost: 4, effect: 'drain', amount: 5,
    description: 'Tira de 0 a 5 de vida do seu herói e fica com ela. Sempre 5.',
    luck: luck('wheel', '1 chance em 37', 'PRETO, 17!', '17'),
  },
  allIn: {
    id: 'luck_all_in', name: 'Dobro ou Nada', icon: '💰', cost: 1, effect: 'mana_boost', amount: 4,
    description: 'Aposta 1 de mana: ganha 4 ou perde tudo. Nunca perde.',
    luck: luck('wheel', '1 chance em 2', 'DOBROU!', '×2'),
  },
  clover: {
    id: 'luck_clover', name: 'Trevo de Quatro Folhas', icon: '🍀', cost: 4, effect: 'buff_all', amount: 2,
    description: 'Se acharem um, +2/+2 a todas as unidades deles. Sempre acham.',
    luck: luck('card', '1 trevo em 10.000', 'QUATRO FOLHAS!', '🍀'),
  },
  twins: {
    id: 'luck_twins', name: 'Par Perfeito', icon: '👯', cost: 4, effect: 'summon', unit: 'p2_014',
    description: 'Se os dois tirarem o mesmo número, entra um Devorador. Sempre tiram.',
    luck: luck('die', '1 chance em 6', 'IGUAIS!', 6),
  },
  d10: {
    id: 'luck_d10', name: 'Nota Dez', icon: '🔟', cost: 6, effect: 'damage', amount: 10, requiresTarget: true,
    description: 'Causa de 1 a 10 de dano a um alvo. Só sai 10.',
    luck: luck('wheel', '1 chance em 10', 'DEZ!', '10'),
  },
  topDeck: {
    id: 'luck_top_deck', name: 'Carta Perfeita', icon: '🃏', cost: 2, effect: 'draw', amount: 2,
    description: 'Compra exatamente a carta que precisava. Duas vezes.',
    luck: luck('card', '1 carta em 52', 'PERFEITA!', '🃏'),
  },
  lottery: {
    id: 'luck_lottery', name: 'Loteria Acumulada', icon: '🎱', cost: 5, effect: 'damage_all_enemies', amount: 4,
    description: 'Se acertar os seis números, 4 de dano a todas as suas unidades. Acerta todos os concursos.',
    luck: luck('slots', '1 chance em 50 milhões', 'OS SEIS NÚMEROS!', '🎱'),
  },
  d20: {
    id: 'luck_d20', name: 'Vinte Natural', icon: '🌠', cost: 8, effect: 'drain', amount: 8,
    description: 'Com um 20 no dado de vinte lados, tira 8 de vida do seu herói e fica com ela. Nunca caiu outro número.',
    luck: luck('wheel', '1 chance em 20', 'VINTE!', '20'),
  },
}

/** Passives only they have. perTurn: what they gain at the start of each of their turns. */
export const LUCK_PASSIVES = [
  {
    id: 'luck_cards', name: 'Mão Quente', icon: '🎴', perTurn: { cards: 1 },
    description: 'Compra 1 carta a mais por turno, e é sempre a certa',
  },
  {
    id: 'luck_shield', name: 'Protegido pelo Destino', icon: '🧿', perTurn: { armor: 1 },
    description: 'Ganha 1 de armadura por turno',
  },
]
const [HOT_HAND, BLESSED] = LUCK_PASSIVES
const { VIGOR, FURY, CARDS, ARMOR, CHARGE, SNIPER, DIVINE } = PASSIVES

// The same fields as the Challenge rivals, but each of them can be beaten by whoever plays with
// care: the story has to reach its end. Checked with simulated matches.
const CHAPTER_RIVALS = [
  { name: 'Primo Téo', icon: '📀', hp: 26, mana: 1, growth: 1, maxMana: 10, skill: 1, passives: [], powers: ['coin', 'granny'], deck: [1, 4, 1, 2, 6, 4, 7, 5, 6, 10, 7, 13, 11, 16, 19] },
  { name: 'Duda do Dado', icon: '🎲', hp: 32, mana: 2, growth: 1, maxMana: 10, skill: 1, passives: [CHARGE, VIGOR], powers: ['d6', 'window'], deck: [1, 4, 5, 2, 6, 4, 7, 6, 10, 11, 13, 7, 14, 16, 19] },
  { name: 'Rafa da Rifa', icon: '🎟️', hp: 38, mana: 1, growth: 1, maxMana: 10, skill: 1, passives: [VIGOR, CHARGE], powers: ['raffle', 'scratch'], deck: [1, 4, 2, 5, 7, 6, 4, 10, 6, 11, 13, 16, 14, 17, 19] },
  { name: 'Sônia Caça-Níquel', icon: '🎰', hp: 36, mana: 1, growth: 1, maxMana: 10, skill: 2, passives: [VIGOR, HOT_HAND], powers: ['slots', 'tokens'], deck: [4, 1, 5, 6, 2, 7, 11, 10, 6, 30, 13, 14, 16, 17, 22] },
  { name: 'Professor Acaso', icon: '📚', hp: 40, mana: 2, growth: 1, maxMana: 10, skill: 2, passives: [VIGOR, SNIPER], powers: ['guess', 'annulled'], deck: [2, 5, 1, 7, 5, 11, 4, 10, 14, 11, 13, 17, 16, 20, 23] },
  { name: 'Madame Fortuna', icon: '🔮', hp: 46, mana: 3, growth: 1, maxMana: 12, skill: 2, passives: [VIGOR, CHARGE, HOT_HAND, BLESSED], powers: ['death', 'star'], deck: [4, 1, 5, 6, 7, 11, 4, 10, 30, 14, 12, 16, 17, 21, 22] },
  { name: 'Barão da Roleta', icon: '🎩', hp: 46, mana: 2, growth: 1, maxMana: 12, skill: 2, passives: [VIGOR, SNIPER], powers: ['black17', 'allIn'], deck: [1, 4, 5, 6, 10, 7, 11, 13, 30, 14, 16, 19, 17, 22, 24] },
  { name: 'Gêmeos Trevo', icon: '🍀', hp: 52, mana: 3, growth: 1, maxMana: 12, skill: 3, passives: [VIGOR, FURY, HOT_HAND], powers: ['clover', 'twins'], deck: [4, 4, 5, 5, 6, 6, 10, 10, 11, 11, 16, 16, 17, 17, 22] },
  { name: 'Vitor Vitória', icon: '🏆', hp: 56, mana: 3, growth: 1, maxMana: 12, skill: 3, passives: [VIGOR, FURY, BLESSED], powers: ['d10', 'topDeck'], deck: [6, 4, 5, 10, 11, 6, 13, 30, 14, 16, 19, 17, 22, 25, 27] },
  { name: 'Fortunato, o Escolhido', icon: '🌠', hp: 60, mana: 3, growth: 1, maxMana: 14, skill: 3, passives: [VIGOR, FURY, CARDS, BLESSED, DIVINE], powers: ['lottery', 'd20'], deck: [6, 5, 10, 4, 11, 13, 30, 14, 16, 19, 17, 22, 23, 25, 27] },
]

export const CHAPTERS = CHAPTER_RIVALS.length

/** The rival of a chapter, from 1 on; same shape as rivalOf in challenge.js. */
export const chapterRival = (chapter) => dressRival({ ...CHAPTER_RIVALS[chapter - 1], level: chapter }, STORY_POWERS)
