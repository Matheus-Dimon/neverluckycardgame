/*
 * The talent tree of each hero: points the player spreads, before the match, over what the hero
 * gets better at. Mirrored in the backend's TalentTree, which applies it online and refuses a
 * build that breaks these rules.
 *
 * - Three paths run down each tree, and each is about one thing (`about`): every talent of it gives that,
 *   from the first row to the last (checked by tests/talents.test.mjs). Nobody has to stay on one, but the last row asks for it.
 * - TALENT_POINTS to spend, at most `max` in each talent: not half of what the tree holds.
 * - A row opens when TIER_GATE points have been spent in the rows above it, for each row above.
 * - From the second row on there is a crossroads, one talent of each path: the ones with the same
 *   `fork` shut each other out. In the fourth row it decides the hero's own power, which one of them
 *   swaps for the other ability (altPower in constants.js).
 * - The last row is only a crossroads, and each of its talents opens with PATH_GATE points already in
 *   its own path.
 *
 * No talent depends on luck. The extra damage of the powers is held to +2 in every tree, so that a
 * power that comes back every turn never outgrows the cards.
 */
import { heroOf } from './constants.js'

export const TALENT_POINTS = 14
export const TIER_GATE = 3
export const PATH_GATE = 5
export const TIERS = 5

/*
 * gives: what each rank adds —
 *   heroHp (life of the hero at the start) · armor (at the start) · turnArmor (each new turn) · startMana
 *   (full mana at the start) · openingCards (in the first hand) · unitHp (defense of every unit) · unitAtk
 *   (attack of every unit that attacks) · meleeHp · meleeAtk · rangedAtk (attack of the archers) · smallHp,
 *   smallAtk (units of SMALL mana or less) · bigHp, bigAtk (units of BIG or more, see boons.js) · tauntHp
 *   (units that taunt) · healBonus (healing of the clerics) · powerDamage (each hero power that deals damage,
 *   per target) · powerBurn (damage to the enemy hero with the first power of each turn) · powerHeal (life of the hero for each power used) · powerDiscount (mana off the powers) ·
 *   spellDamage (each spell that deals damage) · spellBurn (damage to the enemy hero for each spell cast) · spellArmor, spellHeal (for each spell cast) ·
 *   altPower (the other ability).
 */
const node = (id, tier, path, name, icon, gives, max, fork = null) => ({ id, tier, path, name, icon, gives, max, fork })

export const TREES = {
  WARRIOR: {
    name: 'Árvore do Baluarte',
    paths: [
      { id: 'guard', name: 'Guarda', icon: 'shield', about: 'Vida e armadura do seu herói', tone: 'life' },
      { id: 'fury', name: 'Fúria', icon: 'swords', about: 'Ataque das unidades e dano dos poderes', tone: 'blood' },
      { id: 'host', name: 'Hoste', icon: 'flag', about: 'Vida das suas unidades', tone: 'steel' },
    ],
    nodes: [
      node('w_hide', 1, 'guard', 'Pele Curtida', 'heart', { heroHp: 3 }, 3),
      node('w_plate', 1, 'guard', 'Escudo Erguido', 'helm', { armor: 3 }, 2),
      node('w_scars', 1, 'fury', 'Cicatrizes', 'drop', { powerBurn: 1 }, 2),
      node('w_blood', 1, 'fury', 'Sangue Quente', 'flame', { smallAtk: 1 }, 1),
      node('w_ranks', 1, 'host', 'Fileiras Firmes', 'shield', { meleeHp: 1 }, 2),
      node('w_muster', 1, 'host', 'Linha de Escudos', 'gate', { tauntHp: 2 }, 1),
      node('w_iron', 2, 'guard', 'Cota de Malha', 'chain', { armor: 3 }, 1),
      node('w_arm', 2, 'fury', 'Braço Pesado', 'fist', { powerDamage: 1 }, 1),
      node('w_edge', 2, 'fury', 'Lâminas Afiadas', 'sword', { meleeAtk: 1 }, 1),
      node('w_drill', 2, 'host', 'Disciplina', 'chevrons', { unitHp: 1 }, 1),
      node('w_tower', 2, 'guard', 'Escudo Rúnico', 'rune', { spellArmor: 1 }, 2, 'a'),
      node('w_hunt', 2, 'fury', 'Sede de Batalha', 'skull', { bigAtk: 1 }, 2, 'a'),
      node('w_veterans', 2, 'host', 'Veteranos', 'medal', { bigHp: 1 }, 2, 'a'),
      node('w_bulwark', 3, 'guard', 'Couraça de Batalha', 'heart', { heroHp: 4 }, 2),
      node('w_wall', 3, 'guard', 'Muralha de Aço', 'gate', { armor: 4 }, 1),
      node('w_wrath', 3, 'fury', 'Ira do Campeão', 'swords', { unitAtk: 1 }, 1),
      node('w_levy', 3, 'host', 'Leva de Camponeses', 'hand', { smallHp: 1 }, 2),
      node('w_mend', 3, 'guard', 'Armadura Remendada', 'ward', { turnArmor: 1 }, 1, 'b'),
      node('w_trophy', 3, 'fury', 'Troféus de Guerra', 'tomb', { powerBurn: 1 }, 1, 'b'),
      node('w_supply', 3, 'host', 'Curandeiros de Campo', 'cross', { healBonus: 2 }, 1, 'b'),
      node('w_oath', 4, 'guard', 'Juramento de Pedra', 'rune', { heroHp: 6, armor: 3 }, 1, 'c'),
      node('w_master', 4, 'fury', 'Mestre de Armas', 'fist', { powerDamage: 1 }, 1, 'c'),
      node('w_cry', 4, 'host', 'Brado de Guerra', 'horn', { altPower: 1 }, 1, 'c'),
      node('w_colossus', 5, 'guard', 'Muralha Viva', 'crown', { turnArmor: 1, heroHp: 4 }, 1, 'd'),
      node('w_headsman', 5, 'fury', 'Carrasco', 'skull', { powerDiscount: 1, meleeAtk: 1 }, 1, 'd'),
      node('w_warlord', 5, 'host', 'Senhor da Guerra', 'flag', { unitHp: 1, meleeHp: 1 }, 1, 'd'),
    ],
    // What the rivals of the solo duel and the ranked bot bring
    build: { w_ranks: 2, w_muster: 1, w_hide: 1, w_drill: 1, w_edge: 1, w_veterans: 2, w_wrath: 1, w_levy: 2, w_supply: 1, w_cry: 1, w_warlord: 1 },
  },
  MAGE: {
    name: 'Árvore Arcana',
    paths: [
      { id: 'fire', name: 'Chama', icon: 'flame', about: 'Ataque das unidades e dano dos poderes', tone: 'ember' },
      { id: 'arcane', name: 'Arcano', icon: 'rune', about: 'Dano dos poderes e das magias', tone: 'arcane' },
      { id: 'ward', name: 'Guardião', icon: 'ward', about: 'Vida, cura e armadura do seu herói', tone: 'life' },
    ],
    nodes: [
      node('m_ash', 1, 'fire', 'Cinza Cortante', 'swords', { bigAtk: 1 }, 2),
      node('m_cinder', 1, 'fire', 'Brasas Vivas', 'flame', { smallAtk: 1 }, 1),
      node('m_mind', 1, 'arcane', 'Mente Afiada', 'flame', { spellDamage: 1 }, 1),
      node('m_scroll', 1, 'arcane', 'Pergaminho em Brasa', 'scroll', { spellBurn: 1 }, 1),
      node('m_ward', 1, 'ward', 'Barreira Arcana', 'ward', { armor: 3 }, 2),
      node('m_vigor', 1, 'ward', 'Vigor do Estudioso', 'heart', { heroHp: 3 }, 2),
      node('m_burn', 2, 'fire', 'Combustão', 'burst', { powerDamage: 1 }, 1),
      node('m_grace', 2, 'ward', 'Graça Erudita', 'chalice', { powerHeal: 1 }, 2),
      node('m_aegis', 2, 'ward', 'Égide Arcana', 'shield', { heroHp: 3 }, 1),
      node('m_pyre', 2, 'fire', 'Flechas em Chamas', 'bow', { rangedAtk: 1 }, 2, 'a'),
      node('m_veil', 2, 'arcane', 'Véu Cortante', 'rune', { powerBurn: 1 }, 2, 'a'),
      node('m_font', 2, 'ward', 'Fonte da Vida', 'chalice', { spellHeal: 1 }, 2, 'a'),
      node('m_deep', 3, 'arcane', 'Arcano Profundo', 'star', { spellDamage: 1 }, 1),
      node('m_stone', 3, 'ward', 'Pele de Pedra', 'heart', { heroHp: 4 }, 2),
      node('m_scholars', 3, 'fire', 'Lâminas em Brasa', 'sword', { meleeAtk: 1 }, 1),
      node('m_fervor', 3, 'fire', 'Fervor', 'flame', { unitAtk: 1 }, 1, 'b'),
      node('m_library', 3, 'arcane', 'Biblioteca Proibida', 'book', { spellBurn: 1 }, 1, 'b'),
      node('m_rune', 3, 'ward', 'Runa de Guarda', 'shield', { turnArmor: 1 }, 1, 'b'),
      node('m_overload', 4, 'fire', 'Sobrecarga', 'burst', { powerDamage: 1 }, 1, 'c'),
      node('m_frost', 4, 'arcane', 'Lança de Gelo', 'snow', { altPower: 1 }, 1, 'c'),
      node('m_sanctum', 4, 'ward', 'Santuário', 'gate', { heroHp: 5, armor: 3 }, 1, 'c'),
      node('m_phoenix', 5, 'fire', 'Chama Eterna', 'sun', { powerDiscount: 1, rangedAtk: 1 }, 1, 'd'),
      node('m_archmage', 5, 'arcane', 'Arquimago', 'star', { spellDamage: 1, powerBurn: 1 }, 1, 'd'),
      node('m_eternal', 5, 'ward', 'Guardião Eterno', 'crown', { turnArmor: 1, heroHp: 5 }, 1, 'd'),
    ],
    // What the rivals of the solo duel and the ranked bot bring
    build: { m_mind: 1, m_scroll: 1, m_vigor: 2, m_burn: 1, m_aegis: 1, m_veil: 2, m_deep: 1, m_stone: 2, m_library: 1, m_frost: 1, m_archmage: 1 },
  },
  ARCHER: {
    name: 'Árvore do Caçador',
    paths: [
      { id: 'marks', name: 'Pontaria', icon: 'bow', about: 'Ataque das suas unidades', tone: 'steel' },
      { id: 'hunt', name: 'Caçada', icon: 'target', about: 'Dano dos poderes e das magias', tone: 'blood' },
      { id: 'wild', name: 'Ermo', icon: 'moon', about: 'Vida, cura e armadura do seu herói', tone: 'life' },
    ],
    nodes: [
      node('a_eye', 1, 'marks', 'Olho Treinado', 'eye', { rangedAtk: 1 }, 2),
      node('a_pack', 1, 'marks', 'Matilha', 'swords', { smallAtk: 1 }, 1),
      node('a_leech', 1, 'hunt', 'Caça e Sangue', 'drop', { powerBurn: 1 }, 2),
      node('a_trail', 1, 'hunt', 'Rastro', 'flame', { spellBurn: 1 }, 1),
      node('a_light', 1, 'wild', 'Passos Leves', 'heart', { heroHp: 3 }, 2),
      node('a_hide', 1, 'wild', 'Couro de Caça', 'shield', { armor: 2 }, 2),
      node('a_barb', 2, 'hunt', 'Ponta Farpada', 'target', { powerDamage: 1 }, 1),
      node('a_balm', 2, 'wild', 'Unguento de Campo', 'cross', { powerHeal: 1 }, 1),
      node('a_watch', 2, 'wild', 'Vigília', 'ward', { armor: 3 }, 2),
      node('a_scouts', 2, 'marks', 'Presas Grandes', 'skull', { bigAtk: 1 }, 2, 'a'),
      node('a_snare', 2, 'hunt', 'Armadilhas', 'chain', { spellDamage: 1 }, 1, 'a'),
      node('a_fence', 2, 'wild', 'Ervas do Ermo', 'chalice', { spellHeal: 1 }, 2, 'a'),
      node('a_true', 3, 'marks', 'Tiro Certeiro', 'bow', { unitAtk: 1 }, 1),
      node('a_kit', 3, 'marks', 'Facas de Caça', 'sword', { meleeAtk: 1 }, 1),
      node('a_survivor', 3, 'wild', 'Sobrevivente', 'heart', { heroHp: 4 }, 2),
      node('a_beasts', 3, 'marks', 'Feras de Caça', 'skull', { bigAtk: 1, smallAtk: 1 }, 1, 'b'),
      node('a_swift', 3, 'hunt', 'Primeiro Disparo', 'bow', { powerDamage: 1 }, 1, 'b'),
      node('a_bark', 3, 'wild', 'Pele de Casca', 'shield', { turnArmor: 1 }, 1, 'b'),
      node('a_steel', 4, 'marks', 'Ponta de Aço', 'sword', { meleeAtk: 1, bigAtk: 1 }, 1, 'c'),
      node('a_pierce', 4, 'hunt', 'Disparo Perfurante', 'target', { altPower: 1 }, 1, 'c'),
      node('a_den', 4, 'wild', 'Refúgio', 'moon', { heroHp: 5, armor: 3 }, 1, 'c'),
      node('a_legion', 5, 'marks', 'Mil Flechas', 'rain', { rangedAtk: 1, smallAtk: 1 }, 1, 'd'),
      node('a_apex', 5, 'hunt', 'Predador', 'eye', { powerDiscount: 1, powerBurn: 1 }, 1, 'd'),
      node('a_ancient', 5, 'wild', 'Carvalho Ancião', 'crown', { turnArmor: 1, heroHp: 6 }, 1, 'd'),
    ],
    // What the rivals of the solo duel and the ranked bot bring
    build: { a_eye: 2, a_pack: 1, a_light: 2, a_barb: 1, a_watch: 1, a_scouts: 2, a_true: 1, a_kit: 1, a_swift: 1, a_pierce: 1, a_legion: 1 },
  },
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
}

/** What one rank of a talent does, a line for each thing it gives, in Portuguese (translated by tr). */
export function describeTalent(talent, heroId) {
  if (talent.gives.altPower) return [heroOf(heroId)?.altPower?.description || '']
  return Object.entries(talent.gives).map(([kind, amount]) => DESCRIBE[kind](amount))
}

const treeOf = (heroId) => TREES[heroId] || null
export const talentOf = (heroId, id) => treeOf(heroId)?.nodes.find(n => n.id === id) || null

/** Points spent, in all or in the rows before `tier`. build: { talentId: rank } */
export const spent = (heroId, build, beforeTier = Infinity) =>
  Object.entries(build || {}).reduce((sum, [id, rank]) => {
    const t = talentOf(heroId, id)
    return t && t.tier < beforeTier ? sum + rank : sum
  }, 0)

/** Points spent in one path, the last row apart. */
export const spentInPath = (heroId, build, path) =>
  Object.entries(build || {}).reduce((sum, [id, rank]) => {
    const t = talentOf(heroId, id)
    return t && t.path === path && t.tier < TIERS ? sum + rank : sum
  }, 0)

/** Whether the row is open with this build. */
export const tierOpen = (heroId, build, tier) => spent(heroId, build, tier) >= (tier - 1) * TIER_GATE

/** Whether the talent's own path has come far enough for it: only the last row asks. */
export const pathOpen = (heroId, build, talent) => talent.tier < TIERS || spentInPath(heroId, build, talent.path) >= PATH_GATE

/**
 * Every point the tree can take: each talent at its most, and at each crossroads the one that takes most.
 * The Dungeon (rogue.js) gives points floor after floor until the whole tree can be filled.
 */
export function fullTreePoints(heroId) {
  const tree = treeOf(heroId)
  if (!tree) return 0
  const forks = {}
  let plain = 0
  for (const n of tree.nodes) {
    if (n.fork) forks[n.fork] = Math.max(forks[n.fork] || 0, n.max)
    else plain += n.max
  }
  return plain + Object.values(forks).reduce((sum, max) => sum + max, 0)
}

/** Whether the build follows every rule of the tree. points: how many may be spent. */
export function validBuild(heroId, build, points = TALENT_POINTS) {
  if (!treeOf(heroId)) return Object.keys(build || {}).length === 0
  let total = 0
  const taken = new Set()
  for (const [id, rank] of Object.entries(build || {})) {
    const t = talentOf(heroId, id)
    if (!t || !Number.isInteger(rank) || rank < 1 || rank > t.max) return false
    if (!tierOpen(heroId, build, t.tier) || !pathOpen(heroId, build, t)) return false
    if (t.fork && taken.has(t.fork)) return false
    taken.add(t.fork)
    total += rank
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
  if (step > 0 && t.fork) for (const other of treeOf(heroId).nodes) if (other.fork === t.fork && other.id !== id) delete next[other.id]
  return validBuild(heroId, next, points) ? next : null
}

/** What a build adds up to, by kind (see TREES). Nothing for an unknown hero or a broken build. */
export function talentStats(heroId, build, points = TALENT_POINTS) {
  const stats = { ...Object.fromEntries(Object.keys(DESCRIBE).map(kind => [kind, 0])), altPower: false }
  if (!validBuild(heroId, build, points)) return stats
  for (const [id, rank] of Object.entries(build || {})) {
    const { gives } = talentOf(heroId, id)
    if (gives.altPower) stats.altPower = true
    else for (const [kind, amount] of Object.entries(gives)) stats[kind] += amount * rank
  }
  return stats
}

/** The power the hero brings with this build: its own, or the other one from the fourth row. */
export function signaturePower(heroId, build, points = TALENT_POINTS) {
  const hero = heroOf(heroId)
  if (!hero) return null
  return talentStats(heroId, build, points).altPower ? hero.altPower : hero.power
}

/** How the server gets a build: ["w_hide:3", ...]. */
export const encodeBuild = (build) => Object.entries(build || {}).map(([id, rank]) => `${id}:${rank}`)
export const decodeBuild = (list) => Object.fromEntries((list || []).map(entry => {
  const [id, rank] = String(entry).split(':')
  return [id, Number(rank)]
}))

/** The build the rivals of the solo duel use, and the ranked bot (BotBrain mirrors it). */
export const defaultBuild = (heroId) => ({ ...treeOf(heroId)?.build })

/* ── The player's builds, one per hero: this device's copy (talentSync.js) ─────────────── */
const KEY = 'neverlucky.talents'

export function loadBuilds() {
  try {
    const saved = JSON.parse(localStorage.getItem(KEY) || '{}')
    return Object.fromEntries(Object.keys(TREES).map(hero => [hero, validBuild(hero, saved[hero]) ? saved[hero] : {}]))
  } catch {
    return Object.fromEntries(Object.keys(TREES).map(hero => [hero, {}]))
  }
}

export const loadBuild = (heroId) => loadBuilds()[heroId] || {}

export function saveBuild(heroId, build) {
  try {
    const all = loadBuilds()
    all[heroId] = build
    localStorage.setItem(KEY, JSON.stringify(all))
  } catch {
    // Private mode without storage: the build lasts until the page is closed
  }
}

/** The hero powers that deal damage: the talents' powerDamage adds to each of their targets. */
export const DAMAGING_POWERS = ['damage', 'strike', 'double_shot', 'damage_all_enemies', 'frost', 'pierce', 'drain']

/** A power as the hero brings it with these talents: cheaper, or with more damage, and the text says how much. */
export function boostPower(power, stats) {
  if (!power) return power
  const extra = DAMAGING_POWERS.includes(power.effect) ? stats?.powerDamage || 0 : 0
  const off = stats?.powerDiscount || 0
  if (!extra && !off) return power
  const amount = power.amount || 0, boosted = { ...power, cost: Math.max(0, power.cost - off) }
  // Only the number that is the damage changes (and the healing of a drain, which heals what it deals)
  return !extra ? boosted : { ...boosted, amount: amount + extra, description: power.description.replace(new RegExp(power.effect === 'drain' ? `\\b${amount}\\b` : `\\b${amount}(?= de dano)`, 'g'), String(amount + extra)) }
}
