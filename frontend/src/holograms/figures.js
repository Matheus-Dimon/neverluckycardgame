import { CARD_OPTIONS, TOKENS } from '../utils/cards.js'

/*
 * What the stage needs to know about who stands on a card or an altar: the card behind a unit id, the
 * "card" of a hero, and how each one fights. Their bodies are built from code (model/).
 */

/* ── The card behind a unit ─────────────────────────────────── */
const BY_ID = new Map()
for (const card of [...CARD_OPTIONS.P1, ...(CARD_OPTIONS.P2 || []), TOKENS.P1, TOKENS.P2]) BY_ID.set(card.id, card)
export const cardById = (id) => (id ? BY_ID.get(String(id).slice(0, 6)) || BY_ID.get(String(id)) || null : null)

/**
 * A unit the catalog does not know (an id made by a special mode): it still gets a figure, the
 * side's recruit, so that no unit on the field is left without one.
 */
export function standIn(id, side) {
  const prefix = String(id || '').slice(0, 3)
  const token = prefix === 'p2_' || (prefix !== 'p1_' && side === 'theirs') ? TOKENS.P2 : TOKENS.P1
  return { ...token, id: String(id || token.id), standIn: true }
}

/* ── The heroes: the portrait of each one, on the altar of their side ── */
const HEROES = new Map()
/** The "card" of a hero: what the stage needs to raise their figure. portrait: see PixelArt.jsx. */
export function heroCard(portrait) {
  if (!HEROES.has(portrait)) HEROES.set(portrait, { id: `hero-${portrait}`, hero: true, portrait })
  return HEROES.get(portrait)
}
/** How each one casts: 'slam' strikes the ground, 'bow' lets go, 'cast' gathers and throws. */
const HERO_STYLE = { guerreiro: 'slam', vitor: 'slam', barao: 'slam', orc: 'slam', golem: 'slam', arqueiro: 'bow', esqueleto: 'bow' }

/* ── How a card fights ─────────────────────────────────────── */
const CREATURES = new Set(['beast', 'bug', 'dragon', 'bird', 'slime', 'rock', 'horse'])
const CASTERS = new Set(['magic', 'thunder', 'fire', 'choir'])

/*
 * shot: what a ranged unit throws, and the particle it is drawn with (see the atlas in stage.js).
 */
const SHOTS = {
  arrow: { color: '#e8f4ff', sprite: 'spark' }, fire: { color: '#ff8a2a', sprite: 'flame' },
  thunder: { color: '#a8d8ff', sprite: 'star' }, magic: { color: '#c08aff', sprite: 'star' },
  heal: { color: '#7affa0', sprite: 'leaf' }, web: { color: '#f0f0f0', sprite: 'snow' },
  goo: { color: '#8aff6a', sprite: 'smoke' }, breath: { color: '#ff6a2a', sprite: 'flame' },
  feather: { color: '#ffe08a', sprite: 'leaf' }, bone: { color: '#f0ead8', sprite: 'shard' },
  curse: { color: '#9a6aff', sprite: 'void' },
}

/** How a unit fights and what it throws, from its card. */
export function plan(card) {
  if (card?.hero) {
    return {
      hero: true, voice: 'man', style: HERO_STYLE[card.portrait.split('-')[0]] || 'cast', shot: 'magic', shotColor: SHOTS.magic.color, shotSprite: SHOTS.magic.sprite,
    }
  }
  const voice = card?.voice || 'man'
  const type = card?.type?.name
  const isWarrior = type === 'Guerreiro'
  const isCleric = type === 'Clérigo'
  const creature = CREATURES.has(voice)
  let style = isWarrior ? 'melee' : 'cast'
  let shot = isCleric ? 'heal' : 'magic'
  if (!isWarrior && !isCleric) {
    if (CASTERS.has(voice)) shot = voice === 'choir' ? 'magic' : voice
    else if (voice === 'dragon') shot = 'breath'
    else if (voice === 'bird') shot = 'feather'
    else if (voice === 'bug') shot = 'web'
    else if (voice === 'slime') shot = 'goo'
    else if (voice === 'bones') { style = 'bow'; shot = 'bone' }
    else if (voice === 'undead') shot = 'curse'
    else if (!creature) { style = 'bow'; shot = 'arrow' }
  }
  return { voice, style, shot, shotColor: SHOTS[shot].color, shotSprite: SHOTS[shot].sprite }
}
