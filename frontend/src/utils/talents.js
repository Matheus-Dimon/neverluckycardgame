/*
 * The talent tree of each hero: points the player spreads, before the match, over what the hero
 * gets better at. Mirrored in the backend's TalentTree, which applies it online and refuses a
 * build that breaks these rules.
 *
 * - TALENT_POINTS to spend, at most `max` in each talent.
 * - A row opens when TIER_GATE points have been spent in the rows above it, for each row above.
 * - The last row is a choice: one talent of it, never both. One of them swaps the hero's own power
 *   for the hero's other ability (altPower in constants.js).
 *
 * No talent depends on luck. The extra damage of the powers is held to +2 in every tree, so that a
 * power that comes back every turn never outgrows the cards.
 */
import { heroOf } from './constants.js'

export const TALENT_POINTS = 10
export const TIER_GATE = 3
export const TIERS = 4

/*
 * kind: what each rank gives, `per` each —
 *   heroHp (life of the hero at the start) · armor (at the start) · unitHp (defense of every unit) ·
 *   unitAtk (attack of every unit that attacks) · meleeHp · meleeAtk · rangedAtk (attack of the
 *   archers) · healBonus (healing of the clerics) · powerDamage (each hero power that deals damage,
 *   per target) · spellDamage (each spell that deals damage) · altPower (the other ability).
 */
const node = (id, tier, name, icon, kind, per, max, choice = false) => ({ id, tier, name, icon, kind, per, max, choice })

export const TREES = {
  WARRIOR: {
    name: 'Árvore do Baluarte',
    nodes: [
      node('w_hide', 1, 'Pele Curtida', 'heart', 'heroHp', 3, 3),
      node('w_ranks', 1, 'Fileiras Firmes', 'shield', 'meleeHp', 1, 2),
      node('w_plate', 1, 'Escudo Erguido', 'helm', 'armor', 3, 2),
      node('w_arm', 2, 'Braço Pesado', 'fist', 'powerDamage', 1, 1),
      node('w_edge', 2, 'Lâminas Afiadas', 'sword', 'meleeAtk', 1, 1),
      node('w_drill', 2, 'Disciplina', 'chevrons', 'unitHp', 1, 1),
      node('w_iron', 2, 'Cota de Malha', 'chain', 'armor', 3, 1),
      node('w_bulwark', 3, 'Couraça de Batalha', 'heart', 'heroHp', 4, 2),
      node('w_wrath', 3, 'Ira do Campeão', 'swords', 'unitAtk', 1, 1),
      node('w_wall', 3, 'Muralha de Aço', 'gate', 'armor', 4, 1),
      node('w_cry', 4, 'Brado de Guerra', 'horn', 'altPower', 1, 1, true),
      node('w_master', 4, 'Mestre de Armas', 'fist', 'powerDamage', 1, 1, true),
    ],
  },
  MAGE: {
    name: 'Árvore Arcana',
    nodes: [
      node('m_mind', 1, 'Mente Afiada', 'flame', 'spellDamage', 1, 1),
      node('m_ward', 1, 'Barreira Arcana', 'ward', 'armor', 3, 2),
      node('m_vigor', 1, 'Vigor do Estudioso', 'heart', 'heroHp', 3, 2),
      node('m_burn', 2, 'Combustão', 'burst', 'powerDamage', 1, 1),
      node('m_grace', 2, 'Graça Erudita', 'chalice', 'healBonus', 1, 2),
      node('m_aegis', 2, 'Égide dos Aprendizes', 'shield', 'unitHp', 1, 1),
      node('m_deep', 3, 'Arcano Profundo', 'star', 'spellDamage', 1, 1),
      node('m_stone', 3, 'Pele de Pedra', 'heart', 'heroHp', 4, 2),
      node('m_scholars', 3, 'Tutores de Tiro', 'bow', 'rangedAtk', 1, 1),
      node('m_frost', 4, 'Lança de Gelo', 'snow', 'altPower', 1, 1, true),
      node('m_overload', 4, 'Sobrecarga', 'burst', 'powerDamage', 1, 1, true),
    ],
  },
  ARCHER: {
    name: 'Árvore do Caçador',
    nodes: [
      node('a_eye', 1, 'Olho Treinado', 'eye', 'rangedAtk', 1, 2),
      node('a_light', 1, 'Passos Leves', 'heart', 'heroHp', 3, 2),
      node('a_hide', 1, 'Couro de Caça', 'shield', 'meleeHp', 1, 2),
      node('a_barb', 2, 'Ponta Farpada', 'target', 'powerDamage', 1, 1),
      node('a_balm', 2, 'Unguento de Campo', 'cross', 'healBonus', 1, 1),
      node('a_watch', 2, 'Vigília', 'ward', 'armor', 3, 2),
      node('a_true', 3, 'Tiro Certeiro', 'bow', 'unitAtk', 1, 1),
      node('a_survivor', 3, 'Sobrevivente', 'heart', 'heroHp', 4, 2),
      node('a_kit', 3, 'Kit de Campanha', 'chest', 'unitHp', 1, 1),
      node('a_pierce', 4, 'Disparo Perfurante', 'target', 'altPower', 1, 1, true),
      node('a_steel', 4, 'Ponta de Aço', 'sword', 'powerDamage', 1, 1, true),
    ],
  },
}

const DESCRIBE = {
  heroHp: (v) => `+${v} de vida do herói no início`,
  armor: (v) => `+${v} de armadura no início`,
  unitHp: (v) => `Suas unidades entram com +${v} de vida`,
  unitAtk: (v) => `Suas unidades que atacam entram com +${v} de ataque`,
  meleeHp: (v) => `Suas unidades corpo a corpo entram com +${v} de vida`,
  meleeAtk: (v) => `Suas unidades corpo a corpo entram com +${v} de ataque`,
  rangedAtk: (v) => `Seus arqueiros entram com +${v} de ataque`,
  healBonus: (v) => `Seus clérigos curam +${v}`,
  powerDamage: (v) => `Seus poderes causam +${v} de dano a cada alvo`,
  spellDamage: (v) => `Suas magias causam +${v} de dano`,
}

/** What one rank of a talent does, in Portuguese (translated by tr). */
export function describeTalent(talent, heroId) {
  if (talent.kind === 'altPower') return heroOf(heroId)?.altPower?.description || ''
  return DESCRIBE[talent.kind](talent.per)
}

const treeOf = (heroId) => TREES[heroId] || null
export const talentOf = (heroId, id) => treeOf(heroId)?.nodes.find(n => n.id === id) || null

/** Points spent, in all or in the rows before `tier`. build: { talentId: rank } */
export const spent = (heroId, build, beforeTier = Infinity) =>
  Object.entries(build || {}).reduce((sum, [id, rank]) => {
    const t = talentOf(heroId, id)
    return t && t.tier < beforeTier ? sum + rank : sum
  }, 0)

/** Whether the row is open with this build. */
export const tierOpen = (heroId, build, tier) => spent(heroId, build, tier) >= (tier - 1) * TIER_GATE

/**
 * Every point the tree can take: each talent at its most, and one talent of the last row.
 * The Dungeon (rogue.js) gives points floor after floor until the whole tree can be filled.
 */
export function fullTreePoints(heroId) {
  const tree = treeOf(heroId)
  if (!tree) return 0
  const plain = tree.nodes.filter(n => !n.choice).reduce((sum, n) => sum + n.max, 0)
  return plain + Math.max(0, ...tree.nodes.filter(n => n.choice).map(n => n.max))
}

/** Whether the build follows every rule of the tree. points: how many may be spent. */
export function validBuild(heroId, build, points = TALENT_POINTS) {
  if (!treeOf(heroId)) return Object.keys(build || {}).length === 0
  let total = 0, choices = 0
  for (const [id, rank] of Object.entries(build || {})) {
    const t = talentOf(heroId, id)
    if (!t || !Number.isInteger(rank) || rank < 1 || rank > t.max) return false
    if (!tierOpen(heroId, build, t.tier)) return false
    if (t.choice) choices++
    total += rank
  }
  return total <= points && choices <= 1
}

/** The build with one more (step 1) or one less (step -1) rank of the talent; null if not allowed. */
export function changeRank(heroId, build, id, step, points = TALENT_POINTS) {
  const t = talentOf(heroId, id)
  if (!t) return null
  const rank = (build[id] || 0) + step
  const next = { ...build }
  if (rank <= 0) delete next[id]
  else next[id] = rank
  // A choice of the last row replaces the other one
  if (step > 0 && t.choice) for (const other of treeOf(heroId).nodes) if (other.choice && other.id !== id) delete next[other.id]
  return validBuild(heroId, next, points) ? next : null
}

/** What a build adds up to, by kind (see TREES). Nothing for an unknown hero or a broken build. */
export function talentStats(heroId, build, points = TALENT_POINTS) {
  const stats = { heroHp: 0, armor: 0, unitHp: 0, unitAtk: 0, meleeHp: 0, meleeAtk: 0, rangedAtk: 0, healBonus: 0, powerDamage: 0, spellDamage: 0, altPower: false }
  if (!validBuild(heroId, build, points)) return stats
  for (const [id, rank] of Object.entries(build || {})) {
    const t = talentOf(heroId, id)
    if (t.kind === 'altPower') stats.altPower = true
    else stats[t.kind] += t.per * rank
  }
  return stats
}

/** The power the hero brings with this build: its own, or the other one from the last row. */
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

/**
 * The build the rivals of the solo duel use, and the ranked bot (BotBrain mirrors it): three points
 * in each of the first rows, in the order of the tree, then the hero's other ability.
 */
export function defaultBuild(heroId) {
  const tree = treeOf(heroId)
  if (!tree) return {}
  const build = {}
  for (let tier = 1; tier < TIERS; tier++) {
    let left = TIER_GATE
    for (const t of tree.nodes.filter(n => n.tier === tier)) {
      const take = Math.min(left, t.max)
      if (take > 0) build[t.id] = take
      left -= take
    }
  }
  const alt = tree.nodes.find(n => n.kind === 'altPower')
  if (alt) build[alt.id] = 1
  return build
}

/* ── The player's builds, one per hero, kept on this device ─────────────── */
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

/** A power as the hero brings it with these talents: more damage, and the text says how much. */
export function boostPower(power, stats) {
  const extra = stats?.powerDamage || 0
  if (!power || !extra || !DAMAGING_POWERS.includes(power.effect)) return power
  const amount = power.amount || 0
  // Only the number that is the damage changes (and the healing of a drain, which heals what it deals)
  return { ...power, amount: amount + extra, description: power.description.replace(new RegExp(power.effect === 'drain' ? `\\b${amount}\\b` : `\\b${amount}(?= de dano)`, 'g'), String(amount + extra)) }
}
