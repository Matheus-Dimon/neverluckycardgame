import { CARD_OPTIONS } from './cards.js'
import { ATTACK_CUT, rivalOf } from './challenge.js'
import { TALENT_POINTS, fullTreePoints, validBuild } from './talents.js'
import { rogueAPI } from './api.js'
import { boonOffers, boonStats } from './boons.js'

/*
 * The Dungeon, the roguelike mode. The player picks a hero, three powers, three passives, a deck
 * and a talent build, and goes down floor by floor against the Challenge's rivals:
 * - the life the hero loses stays lost from one floor to the next (REST heals part of it);
 * - each floor won gives TALENT_GROWTH talent points, until the whole tree can be filled;
 * - after each floor the player takes ONE reward: an improvement, for the hero, for the units or of
 *   tactics (more mana to start with, more cards...), which is a relic every five floors (boons.js);
 *   or a card; or a unit of the deck forged stronger; or rest, or a card less;
 * - the rivals get tougher faster than in the Challenge, since the hero does too;
 * - the first defeat ends the run. Leaving a fight halfway counts as a defeat.
 * Nothing in it depends on luck, as everywhere in the game: the rivals and the rewards of each floor
 * are always the same, so the runs of two players can be compared in the ranking.
 */

export const TALENT_GROWTH = 1
export const REST = 0.4 // of the life lost, healed after each victory
export const MAX_DECK = 30
export const MIN_DECK = 12 // no fewer cards than this can be left by throwing cards away
export const MAX_COPIES = 3
export const FORGE = 2 // attack (or healing) and life that each forging adds to a unit of the deck
export const MAX_FORGE = 3 // how many times the same unit can be forged
// The rivals bring from the Challenge the extra life of their units, their mana, their decks and their
// draws. The Dungeon adds numbers of its own. They have this much of the hero life they have there: less
// at first, since the hero's wounds stay, and more each floor, to keep up with the improvements. That
// alone decides little, though (measured with scripts/balance): their units hit 1 less than there on the
// first floors, 1 harder every HARDER_EVERY floors, and below the floor DEEP, where whoever is left has a
// run too strong for the Challenge's numbers, each floor gives them 1 more attack and 1 more life. On 25
// December 2026 the "strong" player of scripts/balance won 2.2 floors a run (200 runs); before, 3.75.
// On 25 December 2026 the Dungeon got harder than the other two without any more life (see POWER_EDGE in
// challenge.js): its rivals no longer hit 1 less on the first floors but 1 more than the Challenge's, hit 1
// harder every 3 floors (it was 4) and their powers deal DUNGEON_EDGE more damage than there.
const RIVAL_LIFE = 0.9, RIVAL_GROWTH = 0.08, RIVAL_MOST = 2
const HARDER_EVERY = 3, DEEP = 4, DUNGEON_EDGE = 1
const below = (floor) => Math.max(0, floor - DEEP)
const attackCut = (floor) => ATTACK_CUT - DUNGEON_EDGE - Math.floor((floor - 1) / HARDER_EVERY) - below(floor)
const rivalLife = (floor) => Math.min(RIVAL_MOST, RIVAL_LIFE + RIVAL_GROWTH * (floor - 1))

/** How much of the life lost heals after each victory of this run. */
export const restOf = (run) => Math.min(1, REST + (boonStats(run.boons).firstAid || 0))

/** The rival of a floor: the Challenge's, with the numbers of that depth. */
export function rogueRival(floor) {
  const rival = rivalOf(floor)
  return {
    ...rival, hp: Math.round(rival.hp * rivalLife(floor)), attackCut: attackCut(floor), unitLife: rival.unitLife + below(floor), rogue: true,
    talents: { ...rival.talents, powerDamage: (rival.talents?.powerDamage || 0) + DUNGEON_EDGE },
  }
}

/** The talent points of a run on a floor: the usual, then more each floor, up to the whole tree. */
export const talentPoints = (hero, floor) => Math.min(fullTreePoints(hero) || TALENT_POINTS, TALENT_POINTS + TALENT_GROWTH * (floor - 1))

const POOL = [...CARD_OPTIONS.P1].sort((a, b) => a.id.localeCompare(b.id))
const manaOf = (id) => POOL.find(c => c.id === id)?.mana ?? 99

const isUnit = (id) => POOL.find(c => c.id === id)?.kind !== 'spell'

/** The units of the deck that can still be forged, one entry each. */
export const forgeable = (run) => [...new Set(run.deck)].filter(id => isUnit(id) && (run.forged?.[id] || 0) < MAX_FORGE)

/**
 * What can be chosen after winning a floor (always the same for the same floor and run):
 * one thing among the boons, three improvements, and the spoils: two cards of about the floor's
 * strength, forging a unit, and rest (odd floors) or throwing a card away (even ones).
 */
export function rewardsOf(floor, run) {
  const { deck } = run
  const top = Math.min(10, 2 + floor)
  const bottom = Math.max(1, top - 4)
  const copies = (id) => deck.filter(d => d === id).length
  const candidates = POOL.filter(c => c.mana >= bottom && c.mana <= top && copies(c.id) < MAX_COPIES)
  const spoils = []
  if (deck.length < MAX_DECK && candidates.length) {
    const first = candidates[(floor * 7) % candidates.length]
    let i = (floor * 13 + 3) % candidates.length
    if (candidates[i].id === first.id) i = (i + 1) % candidates.length
    spoils.push({ type: 'card', card: first.id })
    if (candidates[i].id !== first.id) spoils.push({ type: 'card', card: candidates[i].id })
  }
  if (forgeable(run).length) spoils.push({ type: 'forge' })
  spoils.push(floor % 2 === 1 || deck.length <= MIN_DECK ? { type: 'rest' } : { type: 'purge' })
  return { boons: boonOffers(floor, run.boons), spoils }
}

/** A card of the deck as the run has it: forged units are stronger. */
export function forgedCard(card, forged) {
  const times = card.kind === 'spell' ? 0 : forged?.[card.id] || 0
  if (!times) return card
  const more = FORGE * times
  return { ...card, forge: times, defense: card.defense + more, ...(card.healValue ? { healValue: card.healValue + more } : { attack: card.attack + more }) }
}

/** The deck with a card more, where its cost puts it (the decks are not shuffled: the cheap come first). */
export function withCard(deck, id) {
  const cost = manaOf(id)
  const at = deck.findIndex(other => manaOf(other) > cost)
  return at < 0 ? [...deck, id] : [...deck.slice(0, at), id, ...deck.slice(at)]
}

/* ── The run, kept on this device (and its floors in the account, for the ranking) ── */
const key = () => `neverlucky.rogue.${localStorage.getItem('userId') || 'guest'}`

/**
 * run: { serverId, offline, hero, powers, passives, deck, build, floor (the one to face), score,
 *        wounds (life lost), bonusHp (maximum life of runs from before the improvements), boons (the
 *        improvements and relics taken, in order), forged ({ card: times }), fighting (a fight began
 *        and has not ended), reward ({ boons, spoils } waiting for one choice; boons is null in a run saved when there were
 *        two choices and the improvement had been taken) | null, over }
 */
export function loadRun() {
  try {
    const run = JSON.parse(localStorage.getItem(key()))
    return run && run.hero && Array.isArray(run.deck) ? upToDate(run) : null
  } catch {
    return null
  }
}
/** A run saved before the improvements existed (20 December 2026) goes on, with nothing taken yet. */
function upToDate(run) {
  const now = { ...run, boons: run.boons || [], forged: run.forged || {} }
  if (Array.isArray(run.reward)) now.reward = rewardsOf(Math.max(1, run.floor - 1), now)
  return now
}
export function saveRun(run) {
  try {
    if (run) localStorage.setItem(key(), JSON.stringify(run))
    else localStorage.removeItem(key())
  } catch { /* private mode: the run lasts while the page is open */ }
  return run
}

/** A new run from what the player chose in the setup. */
export const newRun = ({ hero, powers, passives, deck, build }) => ({
  serverId: null, offline: false, hero, powers, passives, deck, build: build || {},
  floor: 1, score: 0, wounds: 0, bonusHp: 0, boons: [], forged: {}, fighting: false, reward: null, over: false,
})

/** Takes one of the improvements offered on the floor just won, as its reward. */
export function takeBoon(given, id) {
  const run = loadRun() || given // what is saved: the account's answer may have come meanwhile
  if (!run.reward?.boons?.includes(id)) return run
  return saveRun({ ...run, boons: [...run.boons, id], reward: null })
}

/** Takes one of the spoils, as the floor's reward. card: the one to forge or to throw away. */
export function takeSpoil(given, index, card = null) {
  const run = loadRun() || given
  const offer = run.reward?.spoils[index]
  if (!offer) return run
  const next = { ...run, reward: null }
  if (offer.type === 'card' && run.deck.length < MAX_DECK) next.deck = withCard(run.deck, offer.card)
  if (offer.type === 'rest') next.wounds = 0
  if (offer.type === 'forge') {
    if (!forgeable(run).includes(card)) return run
    next.forged = { ...run.forged, [card]: (run.forged[card] || 0) + 1 }
  }
  if (offer.type === 'purge') {
    const at = run.deck.indexOf(card)
    if (at < 0 || run.deck.length <= MIN_DECK) return run
    next.deck = run.deck.filter((_, i) => i !== at)
  }
  return saveRun(next)
}

/** A new build for the run, if the tree allows it with the floor's points. */
export function setBuild(given, build) {
  const run = loadRun() || given
  if (!validBuild(run.hero, build, talentPoints(run.hero, run.floor))) return run
  return saveRun({ ...run, build })
}

/**
 * The end of a fight: the life left, the rounds, whether it was won. fullHp: the hero's life
 * at full on that floor. Returns the run as it is now and what the account says (or null offline).
 */
export async function finishFloor(run, { won, life, rounds, fullHp }) {
  const floor = run.floor
  let next
  if (won) {
    const lost = Math.max(0, fullHp - life)
    next = {
      ...run, fighting: false, floor: floor + 1,
      wounds: Math.round(lost * (1 - restOf(run))),
      reward: rewardsOf(floor, run),
    }
  } else {
    next = { ...run, fighting: false, over: true, reward: null }
  }
  saveRun(next)
  const { account, serverId, offline } = await report(next, { floor, won, life, rounds })
  next = { ...(loadRun() || next), serverId, offline, score: run.score + (account?.gained ?? 0) }
  saveRun(next)
  return { run: next, account, gained: account?.gained ?? null }
}

/** Sends the floor to the account. The first floor of a run opens it there. */
async function report(run, result) {
  if (run.offline) return { account: null, serverId: run.serverId, offline: true }
  let serverId = run.serverId
  try {
    if (!serverId) serverId = (await rogueAPI.start(run.hero)).run?.id
    const account = await rogueAPI.result({ runId: serverId, ...result })
    return { account, serverId, offline: false }
  } catch (error) {
    // Without the account (offline, or a guest) the run goes on in this device, out of the ranking
    console.error('Dungeon floor not saved in the account:', error)
    return { account: null, serverId, offline: true }
  }
}

/** Ends the run here, in this device and in the account. */
export async function abandonRun() {
  saveRun(null)
  try { return await rogueAPI.abandon() } catch { return null }
}

/** The run of the account (the ranking), or null without the server. */
export async function loadAccount() {
  try { return await rogueAPI.mine() } catch { return null }
}
