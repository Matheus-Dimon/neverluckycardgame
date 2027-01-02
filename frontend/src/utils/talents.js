/*
 * The talent tree of each hero: points the player spreads, before the match, over what the hero
 * gets better at. Mirrored in the backend's TalentTree, which applies it online and refuses a
 * build that breaks these rules.
 *
 * - Three paths run down each tree, and each is about one thing (`about`): the damage of powers, spells
 *   and card effects; the attack and life of the cards; more mana and cards to start with and lower costs.
 * - In every path the second and the fourth rows are the hero's life and armor, so no path is all attack.
 *   The damage and the attack talents give 1, and no path offers the same thing twice.
 * - At the end of each path, with its five rows taken, waits one of three powers of its own, free: only
 *   one in the whole tree, and it takes the place of the hero's power.
 * - TALENT_POINTS to spend: one path whole (PATH_POINTS) and three rows of another.
 * - Each row of a path is a crossroads of three talents: only one of them can be held. A talent takes
 *   two ranks of 1 point, or one rank of 2 (`cost`), so every row is worth 2 points.
 * - A row opens when TIER_GATE points per row above it have been spent in that same path.
 * - One talent of the fourth row swaps the hero's own power for the other ability (altPower).
 *
 * No talent depends on luck. No build raises the damage of the powers by more than PATH limits
 * (see tests/talents.test.mjs), and nothing a card or a power costs goes under 1.
 */
import { HERO_BONUS, heroOf } from './constants.js'

export const TALENT_POINTS = 16
export const PATH_POINTS = 10
export const TIER_GATE = 2
export const TIERS = 5
export const CAPSTONE_TIER = TIERS + 1

/*
 * gives: what each rank adds —
 *   heroHp (life of the hero at the start) · armor (at the start) · turnArmor (each new turn) · startMana
 *   (full mana at the start) · openingCards (in the first hand) · unitHp (defense of every unit) · unitAtk
 *   (attack of every unit that attacks) · meleeHp · meleeAtk · rangedAtk (attack of the archers) · smallHp,
 *   smallAtk (units of SMALL mana or less) · bigHp, bigAtk (units of BIG or more, see boons.js) · tauntHp
 *   (units that taunt) · healBonus (healing of the clerics) · powerDamage (each hero power that deals damage,
 *   per target) · powerBurn (damage to the enemy hero with the first power of each turn) · powerHeal (life of the hero for each power used) · powerDiscount (mana off the powers) ·
 *   spellDamage (each spell that deals damage) · spellBurn (damage to the enemy hero for each spell cast) · spellArmor, spellHeal (for each spell cast) ·
 *   effectDamage (the damage the battlecries and last words of the units deal) · spellDiscount (mana off the
 *   spells), smallDiscount, midDiscount, bigDiscount (mana off the units of SMALL or less, in between, of BIG
 *   or more) · altPower (the other ability) · special (the power of the end of a path: the node's id is
 *   the power's, see HEROES.specials).
 */
const node = (id, tier, path, name, icon, gives, max) =>
  ({ id, tier, path, name, icon, gives, max, cost: max === 1 ? 2 : 1, fork: `${path}${tier}` })

// The mage's passive: one point of damage to the powers, the spells and the effects of the cards
const ALL_DAMAGE = { powerDamage: 1, spellDamage: 1, effectDamage: 1 }

export const TREES = {
  WARRIOR: {
    name: 'Árvore do Baluarte',
    paths: [
      { id: 'magic', name: 'Fúria', icon: 'burst', about: 'Dano dos poderes, das magias e dos efeitos de cartas', tone: 'blood' },
      { id: 'army', name: 'Hoste', icon: 'flag', about: 'Ataque e vida das suas cartas', tone: 'steel' },
      { id: 'mana', name: 'Comando', icon: 'horn', about: 'Mana, cartas na mão e custos menores', tone: 'arcane' },
    ],
    nodes: [
      node('w_d1a', 1, 'magic', 'Cicatrizes', 'drop', { powerDamage: 1 }, 1),
      node('w_d1b', 1, 'magic', 'Aço Explosivo', 'burst', { effectDamage: 1 }, 1),
      node('w_d1c', 1, 'magic', 'Runas de Guerra', 'rune', { spellDamage: 1 }, 1),
      node('w_d2a', 2, 'magic', 'Vitalidade', 'heart', { heroHp: 2 }, 2),
      node('w_d2b', 2, 'magic', 'Couraça', 'shield', { armor: 2 }, 2),
      node('w_d2c', 2, 'magic', 'Escudo Rúnico', 'ward', { spellArmor: 1 }, 1),
      node('w_d3a', 3, 'magic', 'Troféus de Guerra', 'tomb', { powerBurn: 1 }, 1),
      node('w_d3b', 3, 'magic', 'Estilhaços', 'flame', { spellBurn: 1 }, 1),
      node('w_d3c', 3, 'magic', 'Manual de Cerco', 'book', { powerDiscount: 1 }, 1),
      node('w_d4a', 4, 'magic', 'Vigília', 'gate', { turnArmor: 1 }, 1),
      node('w_d4b', 4, 'magic', 'Segundo Fôlego', 'cross', { powerHeal: 1 }, 1),
      node('w_d4c', 4, 'magic', 'Alívio', 'chalice', { spellHeal: 1 }, 1),
      node('w_d5a', 5, 'magic', 'Carrasco', 'crown', { spellDiscount: 1 }, 1),
      node('w_d5b', 5, 'magic', 'Fim dos Tempos', 'star', { openingCards: 1 }, 1),
      node('w_d5c', 5, 'magic', 'Apocalipse de Ferro', 'burst', { healBonus: 1 }, 1),
      node('w_u1a', 1, 'army', 'Fileiras Firmes', 'shield', { meleeHp: 1 }, 1),
      node('w_u1b', 1, 'army', 'Sangue Quente', 'flame', { smallAtk: 1 }, 1),
      node('w_u1c', 1, 'army', 'Linha de Escudos', 'gate', { tauntHp: 1 }, 1),
      node('w_u2a', 2, 'army', 'Vitalidade', 'heart', { heroHp: 2 }, 2),
      node('w_u2b', 2, 'army', 'Couraça', 'shield', { armor: 2 }, 2),
      node('w_u2c', 2, 'army', 'Alívio', 'chalice', { spellHeal: 1 }, 1),
      node('w_u3a', 3, 'army', 'Veteranos', 'medal', { smallHp: 1 }, 1),
      node('w_u3b', 3, 'army', 'Curandeiros de Campo', 'cross', { healBonus: 1 }, 1),
      node('w_u3c', 3, 'army', 'Besteiros de Elite', 'bow', { rangedAtk: 1 }, 1),
      node('w_u4a', 4, 'army', 'Vigília', 'gate', { turnArmor: 1 }, 1),
      node('w_u4b', 4, 'army', 'Segundo Fôlego', 'cross', { powerHeal: 1 }, 1),
      node('w_u4c', 4, 'army', 'Brado de Guerra', 'horn', { altPower: 1 }, 1),
      node('w_u5a', 5, 'army', 'Senhor da Guerra', 'flag', { meleeAtk: 1 }, 1),
      node('w_u5b', 5, 'army', 'Titãs de Aço', 'helm', { bigHp: 2 }, 1),
      node('w_u5c', 5, 'army', 'Vanguarda Imortal', 'sword', { bigAtk: 1 }, 1),
      node('w_m1a', 1, 'mana', 'Estandarte Erguido', 'mana', { startMana: 1 }, 1),
      node('w_m1b', 1, 'mana', 'Soldo Adiantado', 'coins', { openingCards: 1 }, 1),
      node('w_m1c', 1, 'mana', 'Recrutamento Rápido', 'hand', { smallDiscount: 1 }, 1),
      node('w_m2a', 2, 'mana', 'Vitalidade', 'heart', { heroHp: 2 }, 2),
      node('w_m2b', 2, 'mana', 'Couraça', 'shield', { armor: 2 }, 2),
      node('w_m2c', 2, 'mana', 'Segundo Fôlego', 'cross', { powerHeal: 1 }, 1),
      node('w_m3a', 3, 'mana', 'Golpe Ensaiado', 'fist', { powerDiscount: 1 }, 1),
      node('w_m3b', 3, 'mana', 'Arsenal Real', 'helm', { midDiscount: 1 }, 1),
      node('w_m3c', 3, 'mana', 'Mapa de Campanha', 'rune', { spellDiscount: 1 }, 1),
      node('w_m4a', 4, 'mana', 'Vigília', 'gate', { turnArmor: 1 }, 1),
      node('w_m4b', 4, 'mana', 'Escudo Rúnico', 'ward', { spellArmor: 1 }, 1),
      node('w_m4c', 4, 'mana', 'Alívio', 'chalice', { spellHeal: 1 }, 1),
      node('w_m5a', 5, 'mana', 'Grande Estrategista', 'crown', { bigDiscount: 1 }, 1),
      node('w_m5b', 5, 'mana', 'Legião Barata', 'flag', { unitHp: 1 }, 1),
      node('w_m5c', 5, 'mana', 'Máquinas de Cerco', 'gate', { tauntHp: 1 }, 1),
    ],
    // What the rivals of the solo duel and the ranked bot bring, one for each of the bot's styles
    builds: {
      tempo: { w_u1b: 1, w_u2a: 2, w_u3c: 1, w_u4a: 1, w_u5a: 1, w_m1a: 1, w_m2b: 2, w_m3b: 1, hero_warrior_banner: 1 },
      value: { w_m1b: 1, w_m2a: 2, w_m3c: 1, w_m4a: 1, w_m5a: 1, w_u1a: 1, w_u2b: 2, w_u3b: 1, hero_warrior_reserves: 1 },
    },
  },
  MAGE: {
    name: 'Árvore Arcana',
    paths: [
      { id: 'magic', name: 'Chama', icon: 'flame', about: 'Dano dos poderes, das magias e dos efeitos de cartas', tone: 'ember' },
      { id: 'army', name: 'Conclave', icon: 'ward', about: 'Ataque e vida das suas cartas', tone: 'life' },
      { id: 'mana', name: 'Arcano', icon: 'rune', about: 'Mana, cartas na mão e custos menores', tone: 'arcane' },
    ],
    nodes: [
      node('m_d1a', 1, 'magic', 'Mente Afiada', 'flame', { powerDamage: 1 }, 1),
      node('m_d1b', 1, 'magic', 'Faíscas', 'burst', { effectDamage: 1 }, 1),
      node('m_d1c', 1, 'magic', 'Véu Cortante', 'rune', { spellDamage: 1 }, 1),
      node('m_d2a', 2, 'magic', 'Vitalidade', 'heart', { heroHp: 2 }, 2),
      node('m_d2b', 2, 'magic', 'Couraça', 'shield', { armor: 2 }, 2),
      node('m_d2c', 2, 'magic', 'Escudo Rúnico', 'ward', { spellArmor: 1 }, 1),
      node('m_d3a', 3, 'magic', 'Cinzas Vivas', 'drop', { powerBurn: 1 }, 1),
      node('m_d3b', 3, 'magic', 'Maldição Ardente', 'skull', { spellBurn: 1 }, 1),
      node('m_d3c', 3, 'magic', 'Arcano Profundo', 'star', { powerDiscount: 1 }, 1),
      node('m_d4a', 4, 'magic', 'Lança de Gelo', 'snow', { altPower: 1 }, 1),
      node('m_d4b', 4, 'magic', 'Vigília', 'gate', { turnArmor: 1 }, 1),
      node('m_d4c', 4, 'magic', 'Segundo Fôlego', 'cross', { powerHeal: 1 }, 1),
      node('m_d5a', 5, 'magic', 'Chama Eterna', 'sun', { spellDiscount: 1 }, 1),
      node('m_d5b', 5, 'magic', 'Arquimago', 'crown', { openingCards: 1 }, 1),
      node('m_d5c', 5, 'magic', 'Cataclismo', 'skull', { healBonus: 1 }, 1),
      node('m_u1a', 1, 'army', 'Cinza Cortante', 'swords', { meleeHp: 1 }, 1),
      node('m_u1b', 1, 'army', 'Brasas Vivas', 'flame', { smallAtk: 1 }, 1),
      node('m_u1c', 1, 'army', 'Égide Arcana', 'shield', { tauntHp: 1 }, 1),
      node('m_u2a', 2, 'army', 'Vitalidade', 'heart', { heroHp: 2 }, 2),
      node('m_u2b', 2, 'army', 'Couraça', 'shield', { armor: 2 }, 2),
      node('m_u2c', 2, 'army', 'Alívio', 'chalice', { spellHeal: 1 }, 1),
      node('m_u3a', 3, 'army', 'Lâminas em Brasa', 'sword', { smallHp: 1 }, 1),
      node('m_u3b', 3, 'army', 'Pele de Pedra', 'heart', { healBonus: 1 }, 1),
      node('m_u3c', 3, 'army', 'Aprendizes', 'hand', { rangedAtk: 1 }, 1),
      node('m_u4a', 4, 'army', 'Vigília', 'gate', { turnArmor: 1 }, 1),
      node('m_u4b', 4, 'army', 'Segundo Fôlego', 'cross', { powerHeal: 1 }, 1),
      node('m_u4c', 4, 'army', 'Escudo Rúnico', 'ward', { spellArmor: 1 }, 1),
      node('m_u5a', 5, 'army', 'Guardião Eterno', 'crown', { meleeAtk: 1 }, 1),
      node('m_u5b', 5, 'army', 'Golens Arcanos', 'helm', { bigHp: 2 }, 1),
      node('m_u5c', 5, 'army', 'Coro de Fogo', 'bow', { bigAtk: 1 }, 1),
      node('m_m1a', 1, 'mana', 'Fonte de Mana', 'mana', { startMana: 1 }, 1),
      node('m_m1b', 1, 'mana', 'Tomos Pesados', 'book', { openingCards: 1 }, 1),
      node('m_m1c', 1, 'mana', 'Fórmula Curta', 'scroll', { smallDiscount: 1 }, 1),
      node('m_m2a', 2, 'mana', 'Vitalidade', 'heart', { heroHp: 2 }, 2),
      node('m_m2b', 2, 'mana', 'Couraça', 'shield', { armor: 2 }, 2),
      node('m_m2c', 2, 'mana', 'Segundo Fôlego', 'cross', { powerHeal: 1 }, 1),
      node('m_m3a', 3, 'mana', 'Foco Gélido', 'snow', { powerDiscount: 1 }, 1),
      node('m_m3b', 3, 'mana', 'Constelação', 'star', { midDiscount: 1 }, 1),
      node('m_m3c', 3, 'mana', 'Clarividência', 'eye', { spellDiscount: 1 }, 1),
      node('m_m4a', 4, 'mana', 'Vigília', 'gate', { turnArmor: 1 }, 1),
      node('m_m4b', 4, 'mana', 'Escudo Rúnico', 'ward', { spellArmor: 1 }, 1),
      node('m_m4c', 4, 'mana', 'Alívio', 'chalice', { spellHeal: 1 }, 1),
      node('m_m5a', 5, 'mana', 'Senhor do Fluxo', 'crown', { bigDiscount: 1 }, 1),
      node('m_m5b', 5, 'mana', 'Grande Grimório', 'book', { unitHp: 1 }, 1),
      node('m_m5c', 5, 'mana', 'Portal Aberto', 'gate', { tauntHp: 1 }, 1),
    ],
    // What the rivals of the solo duel and the ranked bot bring, one for each of the bot's styles
    builds: {
      tempo: { m_d1c: 1, m_d2a: 2, m_d3b: 1, m_d4b: 1, m_d5b: 1, m_m1a: 1, m_m2b: 2, m_m3b: 1, hero_mage_firerain: 1 },
      value: { m_m1b: 1, m_m2a: 2, m_m3c: 1, m_m4b: 1, m_m5a: 1, m_d1c: 1, m_d2b: 2, m_d3a: 1, hero_mage_prism: 1 },
    },
  },
  ARCHER: {
    name: 'Árvore do Caçador',
    paths: [
      { id: 'magic', name: 'Caçada', icon: 'target', about: 'Dano dos poderes, das magias e dos efeitos de cartas', tone: 'blood' },
      { id: 'army', name: 'Pontaria', icon: 'bow', about: 'Ataque e vida das suas cartas', tone: 'steel' },
      { id: 'mana', name: 'Ermo', icon: 'moon', about: 'Mana, cartas na mão e custos menores', tone: 'life' },
    ],
    nodes: [
      node('a_d1a', 1, 'magic', 'Caça e Sangue', 'drop', { powerDamage: 1 }, 1),
      node('a_d1b', 1, 'magic', 'Pontas Explosivas', 'burst', { effectDamage: 1 }, 1),
      node('a_d1c', 1, 'magic', 'Rastro', 'flame', { spellDamage: 1 }, 1),
      node('a_d2a', 2, 'magic', 'Vitalidade', 'heart', { heroHp: 2 }, 2),
      node('a_d2b', 2, 'magic', 'Couraça', 'shield', { armor: 2 }, 2),
      node('a_d2c', 2, 'magic', 'Escudo Rúnico', 'ward', { spellArmor: 1 }, 1),
      node('a_d3a', 3, 'magic', 'Presa Abatida', 'tomb', { powerBurn: 1 }, 1),
      node('a_d3b', 3, 'magic', 'Veneno de Víbora', 'skull', { spellBurn: 1 }, 1),
      node('a_d3c', 3, 'magic', 'Setas Rúnicas', 'rune', { powerDiscount: 1 }, 1),
      node('a_d4a', 4, 'magic', 'Disparo Perfurante', 'target', { altPower: 1 }, 1),
      node('a_d4b', 4, 'magic', 'Vigília', 'gate', { turnArmor: 1 }, 1),
      node('a_d4c', 4, 'magic', 'Segundo Fôlego', 'cross', { powerHeal: 1 }, 1),
      node('a_d5a', 5, 'magic', 'Predador', 'eye', { spellDiscount: 1 }, 1),
      node('a_d5b', 5, 'magic', 'Tempestade de Setas', 'rain', { openingCards: 1 }, 1),
      node('a_d5c', 5, 'magic', 'Carnificina', 'burst', { healBonus: 1 }, 1),
      node('a_u1a', 1, 'army', 'Olho Treinado', 'eye', { meleeHp: 1 }, 1),
      node('a_u1b', 1, 'army', 'Matilha', 'swords', { smallAtk: 1 }, 1),
      node('a_u1c', 1, 'army', 'Couro de Caça', 'shield', { tauntHp: 1 }, 1),
      node('a_u2a', 2, 'army', 'Vitalidade', 'heart', { heroHp: 2 }, 2),
      node('a_u2b', 2, 'army', 'Couraça', 'shield', { armor: 2 }, 2),
      node('a_u2c', 2, 'army', 'Alívio', 'chalice', { spellHeal: 1 }, 1),
      node('a_u3a', 3, 'army', 'Facas de Caça', 'sword', { smallHp: 1 }, 1),
      node('a_u3b', 3, 'army', 'Filhotes Ferozes', 'hand', { healBonus: 1 }, 1),
      node('a_u3c', 3, 'army', 'Cerca de Espinhos', 'gate', { rangedAtk: 1 }, 1),
      node('a_u4a', 4, 'army', 'Vigília', 'gate', { turnArmor: 1 }, 1),
      node('a_u4b', 4, 'army', 'Segundo Fôlego', 'cross', { powerHeal: 1 }, 1),
      node('a_u4c', 4, 'army', 'Escudo Rúnico', 'ward', { spellArmor: 1 }, 1),
      node('a_u5a', 5, 'army', 'Mil Flechas', 'rain', { meleeAtk: 1 }, 1),
      node('a_u5b', 5, 'army', 'Alfa da Matilha', 'crown', { bigHp: 2 }, 1),
      node('a_u5c', 5, 'army', 'Behemoths', 'helm', { bigAtk: 1 }, 1),
      node('a_m1a', 1, 'mana', 'Acampamento Cedo', 'mana', { startMana: 1 }, 1),
      node('a_m1b', 1, 'mana', 'Passo Silencioso', 'hand', { openingCards: 1 }, 1),
      node('a_m1c', 1, 'mana', 'Peles Vendidas', 'coins', { smallDiscount: 1 }, 1),
      node('a_m2a', 2, 'mana', 'Vitalidade', 'heart', { heroHp: 2 }, 2),
      node('a_m2b', 2, 'mana', 'Couraça', 'shield', { armor: 2 }, 2),
      node('a_m2c', 2, 'mana', 'Segundo Fôlego', 'cross', { powerHeal: 1 }, 1),
      node('a_m3a', 3, 'mana', 'Mira Rápida', 'target', { powerDiscount: 1 }, 1),
      node('a_m3b', 3, 'mana', 'Domador', 'skull', { midDiscount: 1 }, 1),
      node('a_m3c', 3, 'mana', 'Fogueira', 'flame', { spellDiscount: 1 }, 1),
      node('a_m4a', 4, 'mana', 'Vigília', 'gate', { turnArmor: 1 }, 1),
      node('a_m4b', 4, 'mana', 'Escudo Rúnico', 'ward', { spellArmor: 1 }, 1),
      node('a_m4c', 4, 'mana', 'Alívio', 'chalice', { spellHeal: 1 }, 1),
      node('a_m5a', 5, 'mana', 'Espírito do Ermo', 'crown', { bigDiscount: 1 }, 1),
      node('a_m5b', 5, 'mana', 'Bando Veloz', 'flag', { unitHp: 1 }, 1),
      node('a_m5c', 5, 'mana', 'Chamado Ancestral', 'star', { tauntHp: 1 }, 1),
    ],
    // What the rivals of the solo duel and the ranked bot bring, one for each of the bot's styles
    builds: {
      tempo: { a_u1b: 1, a_u2a: 2, a_u3c: 1, a_u4a: 1, a_u5a: 1, a_m1a: 1, a_m2b: 2, a_m3b: 1, hero_archer_pack: 1 },
      value: { a_m1b: 1, a_m2a: 2, a_m3c: 1, a_m4a: 1, a_m5a: 1, a_d1b: 1, a_d2b: 2, a_d3a: 1, hero_archer_ambush: 1 },
    },
  },
  PRIESTESS: {
    name: 'Árvore das Mil Velas',
    paths: [
      { id: 'magic', name: 'Juízo', icon: 'sun', about: 'Dano dos poderes, das magias e dos efeitos de cartas', tone: 'ember' },
      { id: 'army', name: 'Rebanho', icon: 'chalice', about: 'Ataque e vida das suas cartas', tone: 'life' },
      { id: 'mana', name: 'Clausura', icon: 'candle', about: 'Mana, cartas na mão e custos menores', tone: 'arcane' },
    ],
    nodes: [
      node('p_d1a', 1, 'magic', 'Mão Pesada', 'flame', { powerDamage: 1 }, 1),
      node('p_d1b', 1, 'magic', 'Sermão Ardente', 'burst', { effectDamage: 1 }, 1),
      node('p_d1c', 1, 'magic', 'Latim Fluente', 'rune', { spellDamage: 1 }, 1),
      node('p_d2a', 2, 'magic', 'Vitalidade', 'heart', { heroHp: 2 }, 2),
      node('p_d2b', 2, 'magic', 'Couraça', 'shield', { armor: 2 }, 2),
      node('p_d2c', 2, 'magic', 'Escudo Rúnico', 'ward', { spellArmor: 1 }, 1),
      node('p_d3a', 3, 'magic', 'Dedo em Riste', 'target', { powerBurn: 1 }, 1),
      node('p_d3b', 3, 'magic', 'Incenso Forte', 'skull', { spellBurn: 1 }, 1),
      node('p_d3c', 3, 'magic', 'Reza Curta', 'star', { powerDiscount: 1 }, 1),
      node('p_d4a', 4, 'magic', 'Vigília', 'gate', { turnArmor: 1 }, 1),
      node('p_d4b', 4, 'magic', 'Segundo Fôlego', 'cross', { powerHeal: 1 }, 1),
      node('p_d4c', 4, 'magic', 'Alívio', 'chalice', { spellHeal: 1 }, 1),
      node('p_d5a', 5, 'magic', 'Livro Decorado', 'sun', { spellDiscount: 1 }, 1),
      node('p_d5b', 5, 'magic', 'Revelação', 'crown', { openingCards: 1 }, 1),
      node('p_d5c', 5, 'magic', 'Toque Santo', 'cross', { healBonus: 1 }, 1),
      node('p_u1a', 1, 'army', 'Cota Benzida', 'shield', { meleeHp: 1 }, 1),
      node('p_u1b', 1, 'army', 'Noviços Zelosos', 'flame', { smallAtk: 1 }, 1),
      node('p_u1c', 1, 'army', 'Porta do Claustro', 'gate', { tauntHp: 1 }, 1),
      node('p_u2a', 2, 'army', 'Vitalidade', 'heart', { heroHp: 2 }, 2),
      node('p_u2b', 2, 'army', 'Couraça', 'shield', { armor: 2 }, 2),
      node('p_u2c', 2, 'army', 'Alívio', 'chalice', { spellHeal: 1 }, 1),
      node('p_u3a', 3, 'army', 'Pão dos Pequenos', 'medal', { smallHp: 1 }, 1),
      node('p_u3b', 3, 'army', 'Enfermaria', 'cross', { healBonus: 1 }, 1),
      node('p_u3c', 3, 'army', 'Setas Bentas', 'bow', { rangedAtk: 1 }, 1),
      node('p_u4a', 4, 'army', 'Vigília', 'gate', { turnArmor: 1 }, 1),
      node('p_u4b', 4, 'army', 'Segundo Fôlego', 'cross', { powerHeal: 1 }, 1),
      node('p_u4c', 4, 'army', 'Luz da Manhã', 'sun', { altPower: 1 }, 1),
      node('p_u5a', 5, 'army', 'Cruzados', 'flag', { meleeAtk: 1 }, 1),
      node('p_u5b', 5, 'army', 'Catedral Viva', 'helm', { bigHp: 2 }, 1),
      node('p_u5c', 5, 'army', 'Arcanjos', 'sword', { bigAtk: 1 }, 1),
      node('p_m1a', 1, 'mana', 'Lamparina Cheia', 'mana', { startMana: 1 }, 1),
      node('p_m1b', 1, 'mana', 'Breviário', 'book', { openingCards: 1 }, 1),
      node('p_m1c', 1, 'mana', 'Portões Abertos', 'coins', { smallDiscount: 1 }, 1),
      node('p_m2a', 2, 'mana', 'Vitalidade', 'heart', { heroHp: 2 }, 2),
      node('p_m2b', 2, 'mana', 'Couraça', 'shield', { armor: 2 }, 2),
      node('p_m2c', 2, 'mana', 'Segundo Fôlego', 'cross', { powerHeal: 1 }, 1),
      node('p_m3a', 3, 'mana', 'Hábito Antigo', 'eye', { powerDiscount: 1 }, 1),
      node('p_m3b', 3, 'mana', 'Voto de Pobreza', 'star', { midDiscount: 1 }, 1),
      node('p_m3c', 3, 'mana', 'Cânone Breve', 'scroll', { spellDiscount: 1 }, 1),
      node('p_m4a', 4, 'mana', 'Vigília', 'gate', { turnArmor: 1 }, 1),
      node('p_m4b', 4, 'mana', 'Escudo Rúnico', 'ward', { spellArmor: 1 }, 1),
      node('p_m4c', 4, 'mana', 'Alívio', 'chalice', { spellHeal: 1 }, 1),
      node('p_m5a', 5, 'mana', 'Procissão', 'crown', { bigDiscount: 1 }, 1),
      node('p_m5b', 5, 'mana', 'Irmandade', 'flag', { unitHp: 1 }, 1),
      node('p_m5c', 5, 'mana', 'Muro do Convento', 'gate', { tauntHp: 1 }, 1),
    ],
    // What the rivals of the solo duel and the ranked bot bring, one for each of the bot's styles
    builds: {
      tempo: { p_u1b: 1, p_u2a: 2, p_u3b: 1, p_u4a: 1, p_u5a: 1, p_m1a: 1, p_m2b: 2, p_m3b: 1, hero_priestess_choir: 1 },
      value: { p_m1b: 1, p_m2a: 2, p_m3c: 1, p_m4a: 1, p_m5a: 1, p_u1a: 1, p_u2b: 2, p_u3b: 1, hero_priestess_vigil: 1 },
    },
  },
  ENCHANTRESS: {
    name: 'Árvore das Sete Cordas',
    paths: [
      { id: 'magic', name: 'Fortíssimo', icon: 'burst', about: 'Dano dos poderes, das magias e dos efeitos de cartas', tone: 'blood' },
      { id: 'army', name: 'Coral', icon: 'flag', about: 'Ataque e vida das suas cartas', tone: 'life' },
      { id: 'mana', name: 'Improviso', icon: 'rune', about: 'Mana, cartas na mão e custos menores', tone: 'arcane' },
    ],
    nodes: [
      node('e_d1a', 1, 'magic', 'Corda Tensa', 'flame', { powerDamage: 1 }, 1),
      node('e_d1b', 1, 'magic', 'Eco Cortante', 'burst', { effectDamage: 1 }, 1),
      node('e_d1c', 1, 'magic', 'Letra Afiada', 'rune', { spellDamage: 1 }, 1),
      node('e_d2a', 2, 'magic', 'Vitalidade', 'heart', { heroHp: 2 }, 2),
      node('e_d2b', 2, 'magic', 'Couraça', 'shield', { armor: 2 }, 2),
      node('e_d2c', 2, 'magic', 'Escudo Rúnico', 'ward', { spellArmor: 1 }, 1),
      node('e_d3a', 3, 'magic', 'Refrão Chiclete', 'target', { powerBurn: 1 }, 1),
      node('e_d3b', 3, 'magic', 'Desafino Proposital', 'skull', { spellBurn: 1 }, 1),
      node('e_d3c', 3, 'magic', 'Dedilhado Rápido', 'star', { powerDiscount: 1 }, 1),
      node('e_d4a', 4, 'magic', 'Canção de Ninar', 'moon', { altPower: 1 }, 1),
      node('e_d4b', 4, 'magic', 'Vigília', 'gate', { turnArmor: 1 }, 1),
      node('e_d4c', 4, 'magic', 'Segundo Fôlego', 'cross', { powerHeal: 1 }, 1),
      node('e_d5a', 5, 'magic', 'Partitura de Cor', 'sun', { spellDiscount: 1 }, 1),
      node('e_d5b', 5, 'magic', 'Grande Abertura', 'crown', { openingCards: 1 }, 1),
      node('e_d5c', 5, 'magic', 'Canto de Cura', 'cross', { healBonus: 1 }, 1),
      node('e_u1a', 1, 'army', 'Compasso Firme', 'shield', { meleeHp: 1 }, 1),
      node('e_u1b', 1, 'army', 'Coro Infantil', 'flame', { smallAtk: 1 }, 1),
      node('e_u1c', 1, 'army', 'Parede de Som', 'gate', { tauntHp: 1 }, 1),
      node('e_u2a', 2, 'army', 'Vitalidade', 'heart', { heroHp: 2 }, 2),
      node('e_u2b', 2, 'army', 'Couraça', 'shield', { armor: 2 }, 2),
      node('e_u2c', 2, 'army', 'Alívio', 'chalice', { spellHeal: 1 }, 1),
      node('e_u3a', 3, 'army', 'Aprendizes de Flauta', 'medal', { smallHp: 1 }, 1),
      node('e_u3b', 3, 'army', 'Acalanto', 'cross', { healBonus: 1 }, 1),
      node('e_u3c', 3, 'army', 'Cordas de Arco', 'bow', { rangedAtk: 1 }, 1),
      node('e_u4a', 4, 'army', 'Vigília', 'gate', { turnArmor: 1 }, 1),
      node('e_u4b', 4, 'army', 'Segundo Fôlego', 'cross', { powerHeal: 1 }, 1),
      node('e_u4c', 4, 'army', 'Escudo Rúnico', 'ward', { spellArmor: 1 }, 1),
      node('e_u5a', 5, 'army', 'Marcha Batida', 'flag', { meleeAtk: 1 }, 1),
      node('e_u5b', 5, 'army', 'Orquestra Completa', 'helm', { bigHp: 2 }, 1),
      node('e_u5c', 5, 'army', 'Tambores de Guerra', 'sword', { bigAtk: 1 }, 1),
      node('e_m1a', 1, 'mana', 'Afinação Perfeita', 'mana', { startMana: 1 }, 1),
      node('e_m1b', 1, 'mana', 'Repertório Vasto', 'book', { openingCards: 1 }, 1),
      node('e_m1c', 1, 'mana', 'Trupe Barata', 'coins', { smallDiscount: 1 }, 1),
      node('e_m2a', 2, 'mana', 'Vitalidade', 'heart', { heroHp: 2 }, 2),
      node('e_m2b', 2, 'mana', 'Couraça', 'shield', { armor: 2 }, 2),
      node('e_m2c', 2, 'mana', 'Segundo Fôlego', 'cross', { powerHeal: 1 }, 1),
      node('e_m3a', 3, 'mana', 'Ouvido Absoluto', 'eye', { powerDiscount: 1 }, 1),
      node('e_m3b', 3, 'mana', 'Cachê Dividido', 'star', { midDiscount: 1 }, 1),
      node('e_m3c', 3, 'mana', 'Compasso Curto', 'scroll', { spellDiscount: 1 }, 1),
      node('e_m4a', 4, 'mana', 'Vigília', 'gate', { turnArmor: 1 }, 1),
      node('e_m4b', 4, 'mana', 'Escudo Rúnico', 'ward', { spellArmor: 1 }, 1),
      node('e_m4c', 4, 'mana', 'Alívio', 'chalice', { spellHeal: 1 }, 1),
      node('e_m5a', 5, 'mana', 'Turnê Real', 'crown', { bigDiscount: 1 }, 1),
      node('e_m5b', 5, 'mana', 'Harmonia', 'flag', { unitHp: 1 }, 1),
      node('e_m5c', 5, 'mana', 'Cortina de Ferro', 'gate', { tauntHp: 1 }, 1),
    ],
    // What the rivals of the solo duel and the ranked bot bring, one for each of the bot's styles
    builds: {
      tempo: { e_u1b: 1, e_u2a: 2, e_u3a: 1, e_u4a: 1, e_u5a: 1, e_m1a: 1, e_m2b: 2, e_m3c: 1, hero_enchantress_march: 1 },
      value: { e_m1b: 1, e_m2a: 2, e_m3c: 1, e_m4b: 1, e_m5a: 1, e_d1c: 1, e_d2b: 2, e_d3b: 1, hero_enchantress_medley: 1 },
    },
  },
}

// The end of each path: see HEROES.specials. All on one fork: only one can be held
for (const [heroId, tree] of Object.entries(TREES)) {
  tree.nodes.push(...heroOf(heroId).specials.map(({ id, path, name, icon }) =>
    ({ id, tier: CAPSTONE_TIER, path, name, icon, gives: { special: 1 }, max: 1, cost: 0, fork: 'capstone' })))
}

const DESCRIBE = {
  heroHp: (v) => `+${v} de vida do herói no início`,
  armor: (v) => `+${v} de armadura no início`,
  turnArmor: (v) => `+${v} de armadura a cada novo turno seu`,
  startMana: (v) => `Você começa com +${v} de mana máxima`,
  openingCards: (v) => `Sua mão inicial tem +${v} carta`,
  unitHp: (v) => `Suas unidades entram com +${v} de vida`,
  unitAtk: (v) => `Suas unidades que atacam entram com +${v} de ataque`,
  meleeHp: (v) => `Suas unidades corpo a corpo entram com +${v} de vida`,
  meleeAtk: (v) => `Suas unidades corpo a corpo entram com +${v} de ataque`,
  rangedAtk: (v) => `Seus arqueiros entram com +${v} de ataque`,
  smallHp: (v) => `Suas unidades de custo 2 ou menos entram com +${v} de vida`,
  smallAtk: (v) => `Suas unidades de custo 2 ou menos que atacam entram com +${v} de ataque`,
  bigHp: (v) => `Suas unidades de custo 7 ou mais entram com +${v} de vida`,
  bigAtk: (v) => `Suas unidades de custo 7 ou mais que atacam entram com +${v} de ataque`,
  tauntHp: (v) => `Suas unidades com Provocar entram com +${v} de vida`,
  healBonus: (v) => `Seus clérigos curam +${v}`,
  powerDamage: (v) => `Seus poderes causam +${v} de dano a cada alvo`,
  powerBurn: (v) => `O primeiro poder de cada turno causa ${v} de dano ao herói inimigo`,
  powerHeal: (v) => `Cada poder usado cura ${v} de vida do seu herói`,
  powerDiscount: (v) => `Seus poderes custam ${v} de mana a menos`,
  spellDamage: (v) => `Suas magias causam +${v} de dano`,
  spellBurn: (v) => `Cada magia lançada causa ${v} de dano ao herói inimigo`,
  spellArmor: (v) => `Cada magia lançada dá +${v} de armadura`,
  spellHeal: (v) => `Cada magia lançada cura ${v} de vida do seu herói`,
  effectDamage: (v) => `Os efeitos das suas cartas causam +${v} de dano`,
  spellDiscount: (v) => `Suas magias custam ${v} de mana a menos`,
  smallDiscount: (v) => `Suas unidades de custo 2 ou menos custam ${v} de mana a menos`,
  midDiscount: (v) => `Suas unidades de custo 3 a 6 custam ${v} de mana a menos`,
  bigDiscount: (v) => `Suas unidades de custo 7 ou mais custam ${v} de mana a menos`,
}

/** What one rank of a talent does, a line for each thing it gives, in Portuguese (translated by tr). */
export function describeTalent(talent, heroId) {
  if (talent.gives.altPower) return [heroOf(heroId)?.altPower?.description || '']
  if (talent.gives.special) return [heroOf(heroId)?.specials.find(p => p.id === talent.id)?.description || '']
  return Object.entries(talent.gives).map(([kind, amount]) => DESCRIBE[kind](amount))
}

const treeOf = (heroId) => TREES[heroId] || null
export const talentOf = (heroId, id) => treeOf(heroId)?.nodes.find(n => n.id === id) || null

/** Points spent, in all or in the rows before `tier`. build: { talentId: rank } */
export const spent = (heroId, build, beforeTier = Infinity) =>
  Object.entries(build || {}).reduce((sum, [id, rank]) => {
    const t = talentOf(heroId, id)
    return t && t.tier < beforeTier ? sum + rank * t.cost : sum
  }, 0)

/** Points spent in one path, in all or in the rows before `tier`. */
export const spentInPath = (heroId, build, path, beforeTier = Infinity) =>
  Object.entries(build || {}).reduce((sum, [id, rank]) => {
    const t = talentOf(heroId, id)
    return t && t.path === path && t.tier < beforeTier ? sum + rank * t.cost : sum
  }, 0)

/** Whether the row of that path is open with this build. */
export const tierOpen = (heroId, build, tier, path) => spentInPath(heroId, build, path, tier) >= (tier - 1) * TIER_GATE

/**
 * Every point the tree can take: each talent at its most, and at each crossroads the one that takes most.
 * The Dungeon (rogue.js) gives points floor after floor until the whole tree can be filled.
 */
export function fullTreePoints(heroId) {
  const tree = treeOf(heroId)
  if (!tree) return 0
  const forks = {}
  for (const n of tree.nodes) forks[n.fork] = Math.max(forks[n.fork] || 0, n.max * n.cost)
  return Object.values(forks).reduce((sum, max) => sum + max, 0)
}

/** Whether the build follows every rule of the tree. points: how many may be spent. */
export function validBuild(heroId, build, points = TALENT_POINTS) {
  if (!treeOf(heroId)) return Object.keys(build || {}).length === 0
  let total = 0
  const taken = new Set()
  for (const [id, rank] of Object.entries(build || {})) {
    const t = talentOf(heroId, id)
    if (!t || !Number.isInteger(rank) || rank < 1 || rank > t.max) return false
    if (!tierOpen(heroId, build, t.tier, t.path) || taken.has(t.fork)) return false
    taken.add(t.fork)
    total += rank * t.cost
  }
  return total <= points
}

/** The build with one more (step 1) or one less (step -1) rank of the talent; null if not allowed. */
export function changeRank(heroId, build, id, step, points = TALENT_POINTS) {
  const t = talentOf(heroId, id)
  if (!t) return null
  const rank = (build[id] || 0) + step
  const next = { ...build }
  if (rank <= 0) delete next[id]
  else next[id] = rank
  // The other way at a crossroads: the one taken before is left
  if (step > 0) for (const other of treeOf(heroId).nodes) if (other.fork === t.fork && other.id !== id) delete next[other.id]
  // The power of the end of a path goes with it: it costs nothing, so taking a point back is not held by it
  if (step < 0) for (const other of treeOf(heroId).nodes) {
    if (other.tier === CAPSTONE_TIER && other.id !== id && next[other.id] && !tierOpen(heroId, next, other.tier, other.path)) delete next[other.id]
  }
  return validBuild(heroId, next, points) ? next : null
}

/**
 * What a build adds up to, by kind (see TREES). Only the hero's own passive for a broken build, and
 * nothing for an unknown hero. The mage's passive is damage, so it is counted here with the talents.
 */
export function talentStats(heroId, build, points = TALENT_POINTS) {
  const stats = { ...Object.fromEntries(Object.keys(DESCRIBE).map(kind => [kind, 0])), altPower: false, special: null }
  if (heroOf(heroId)?.passive?.kind === 'arcana') for (const kind of Object.keys(ALL_DAMAGE)) stats[kind] += HERO_BONUS
  if (!validBuild(heroId, build, points)) return stats
  for (const [id, rank] of Object.entries(build || {})) {
    const { gives } = talentOf(heroId, id)
    if (gives.altPower) stats.altPower = true
    else if (gives.special) stats.special = id
    else for (const [kind, amount] of Object.entries(gives)) stats[kind] += amount * rank
  }
  return stats
}

/** The power the hero brings with this build: the one of the end of a path, else the other one from the fourth row, else its own. */
export function signaturePower(heroId, build, points = TALENT_POINTS) {
  const hero = heroOf(heroId)
  if (!hero) return null
  const { special, altPower } = talentStats(heroId, build, points)
  return hero.specials.find(p => p.id === special) || (altPower ? hero.altPower : hero.power)
}

/** How the server gets a build: ["w_hide:3", ...]. */
export const encodeBuild = (build) => Object.entries(build || {}).map(([id, rank]) => `${id}:${rank}`)
export const decodeBuild = (list) => Object.fromEntries((list || []).map(entry => {
  const [id, rank] = String(entry).split(':')
  return [id, Number(rank)]
}))

/** The tree a saved deck came with, as a build; an empty one when it is missing or breaks the rules. */
export function deckBuild({ hero, talents } = {}) {
  const build = decodeBuild(talents)
  return validBuild(hero, build) ? build : {}
}

/**
 * The build the rivals of the solo duel use, and the ranked bot (BotBrain mirrors it). Also the one of who
 * puts a setup together on the spot: talents are only chosen in the editing of a deck (TalentSetup).
 */
export const defaultBuild = (heroId, style = 'tempo') => ({ ...treeOf(heroId)?.builds[style] })

/** The hero powers that deal damage: the talents' powerDamage adds to each of their targets. */
export const DAMAGING_POWERS = ['damage', 'strike', 'smite', 'double_shot', 'damage_all_enemies', 'frost', 'pierce', 'drain', 'face']

/** A power as the hero brings it with these talents: cheaper, or with more damage, and the text says how much. */
export function boostPower(power, stats) {
  if (!power) return power
  const extra = [power, ...(power.then || [])].some(step => DAMAGING_POWERS.includes(step.effect)) ? stats?.powerDamage || 0 : 0
  const off = stats?.powerDiscount || 0
  if (!extra && !off) return power
  const cheaper = { ...power, cost: Math.max(0, power.cost - off) }
  if (!extra) return cheaper
  const hit = (step) => DAMAGING_POWERS.includes(step.effect) ? { ...step, amount: step.amount + extra } : step
  // Only the numbers of damage change, "N de dano" (and of a drain, what it deals and what it heals)
  const description = power.effect === 'drain'
    ? power.description.replace(new RegExp(`\\b${power.amount}\\b`, 'g'), String(power.amount + extra))
    : power.description.replace(/\b\d+(?= de dano)/g, (n) => String(Number(n) + extra))
  return { ...hit(cheaper), ...(power.then && { then: power.then.map(hit) }), description }
}
