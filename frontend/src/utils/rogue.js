import { CARD_OPTIONS } from './cards.js'
import { rivalOf } from './challenge.js'
import { TALENT_POINTS, fullTreePoints, validBuild } from './talents.js'
import { rogueAPI } from './api.js'

/*
 * The Dungeon, the roguelike mode. The player picks a hero, three powers, three passives, a deck
 * and a talent build, and goes down floor by floor against the Challenge's rivals:
 * - the life the hero loses stays lost from one floor to the next (REST heals part of it);
 * - each floor won gives TALENT_GROWTH talent points, until the whole tree can be filled;
 * - after each floor the player takes one of three rewards: a card for the deck, or rest / vigor;
 * - the first defeat ends the run. Leaving a fight halfway counts as a defeat.
 * Nothing in it depends on luck, as everywhere in the game: the rivals and the rewards of each floor
 * are always the same, so the runs of two players can be compared in the ranking.
 */

export const TALENT_GROWTH = 1
export const REST = 0.4 // of the life lost, healed after each victory
export const VIGOR = 4 // more maximum life, a reward of the even floors
export const MAX_DECK = 30
export const MAX_COPIES = 3
const RIVAL_LIFE = 0.8 // the rivals have this much of the Challenge's life: here the hero's wounds stay

/** The rival of a floor: the Challenge's, with less life. */
export function rogueRival(floor) {
  const rival = rivalOf(floor)
  return { ...rival, hp: Math.round(rival.hp * RIVAL_LIFE), rogue: true }
}

/** The talent points of a run on a floor: the usual, then more each floor, up to the whole tree. */
export const talentPoints = (hero, floor) => Math.min(fullTreePoints(hero) || TALENT_POINTS, TALENT_POINTS + TALENT_GROWTH * (floor - 1))

const POOL = [...CARD_OPTIONS.P1].sort((a, b) => a.id.localeCompare(b.id))
const manaOf = (id) => POOL.find(c => c.id === id)?.mana ?? 99

/**
 * What can be taken after winning a floor (always the same for the same floor and deck):
 * two cards of about the floor's strength, and rest (odd floors) or vigor (even floors).
 */
export function rewardsOf(floor, deck) {
  const top = Math.min(10, 2 + floor)
  const bottom = Math.max(1, top - 4)
  const copies = (id) => deck.filter(d => d === id).length
  const fits = deck.length < MAX_DECK
  const candidates = POOL.filter(c => c.mana >= bottom && c.mana <= top && copies(c.id) < MAX_COPIES)
  const offers = []
  if (fits && candidates.length) {
    const first = candidates[(floor * 7) % candidates.length]
    let i = (floor * 13 + 3) % candidates.length
    if (candidates[i].id === first.id) i = (i + 1) % candidates.length
    offers.push({ type: 'card', card: first.id })
    if (candidates[i].id !== first.id) offers.push({ type: 'card', card: candidates[i].id })
  }
  offers.push(floor % 2 === 1 ? { type: 'rest' } : { type: 'vigor', amount: VIGOR })
  if (offers.length < 3) offers.push(floor % 2 === 1 ? { type: 'vigor', amount: VIGOR } : { type: 'rest' })
  return offers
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
 *        wounds (life lost), bonusHp (vigor taken), fighting (a fight began and has not ended),
 *        reward (the offers waiting for a choice) | null, over }
 */
export function loadRun() {
  try {
    const run = JSON.parse(localStorage.getItem(key()))
    return run && run.hero && Array.isArray(run.deck) ? run : null
  } catch {
    return null
  }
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
  floor: 1, score: 0, wounds: 0, bonusHp: 0, fighting: false, reward: null, over: false,
})

/** Takes one of the offers of the floor just won. */
export function takeReward(given, index) {
  const run = loadRun() || given // what is saved: the account's answer may have come meanwhile
  const offer = run.reward?.[index]
  if (!offer) return run
  const next = { ...run, reward: null }
  if (offer.type === 'card' && run.deck.length < MAX_DECK) next.deck = withCard(run.deck, offer.card)
  if (offer.type === 'rest') next.wounds = 0
  if (offer.type === 'vigor') next.bonusHp = run.bonusHp + offer.amount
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
      wounds: Math.round(lost * (1 - REST)),
      reward: rewardsOf(floor, run.deck),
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
