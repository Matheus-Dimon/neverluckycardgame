import { hash } from './voices.js'
import { THROATS } from './throats.js'

/*
 * What a unit is heard as when it falls: one short grunt of who it is, never a word. What it is made of
 * is only its body reaching the floor, far below it (sfxRecipes.js, death).
 *
 * Who it is comes from what its card already says, so that a new card needs no list: the class (a
 * warrior holds it in, a cleric sighs, an archer is short and dry), the voice (a mage, a brute, the
 * dead) and the figure (throats.js, made from the roster: a woman, a man, a kid, a goblin, a beast).
 * Stone and bronze have no throat: a construct only creaks.
 *
 * Many who fall at once are not a choir: the strongest and then the nearest are heard, MOST at a time
 * and one a little after the other, and the rest only fall. How high it is, and which take, come from the
 * unit's id and never from chance: only a take just heard gives way to the next one. The match never waits
 * for any of this, nor knows of it.
 */
export const KINDS = ['warrior', 'archer', 'cleric', 'mage', 'undead', 'brute', 'beast', 'construct']
export const TAKES = 3 // recordings of each grunt (scripts/sound/cries.py)
export const MOST = 2 // heard at the same time
export const APART = 360 // ms between those two
const FELT = 90 // ms after the fall begins: the breath leaves them once the blow has been felt (as the heroes': engine/present.js)
const LATE = 500 // ms after its own time a grunt is no longer of that fall
const LONG = 1000 // ms a grunt lasts, at most
const PITCH = 0.04 // how far up or down a unit's own voice is

const CLASS = { Guerreiro: 'warrior', Arqueiro: 'archer', 'Clérigo': 'cleric' }
// A card this build has no figure for: its voice says what throat it has
const BY_VOICE = { rock: 'none', dragon: 'beast', beast: 'beast', bug: 'shrill beast', woman: 'woman', kid: 'kid', goblin: 'goblin' }

/** { kind: one of KINDS, name: its event in sfxRecipes.js, voice: whether it comes out of a throat } */
export function cryOf(card) {
  const voice = card?.voice
  const throat = THROATS[String(card?.id).slice(0, 6)] || BY_VOICE[voice] || 'man'
  if (throat === 'none') return { kind: 'construct', name: voice === 'iron' ? 'creak.iron' : 'creak.stone', voice: false }
  if (throat.endsWith('beast')) return { kind: 'beast', name: throat === 'beast' ? 'grunt.beast' : 'grunt.beast.shrill', voice: true }
  const who = throat.replace('dead ', '')
  const dead = who !== throat || voice === 'undead' || voice === 'bones'
  const kind = voice === 'magic' || voice === 'thunder' ? 'mage'
    : voice === 'orc' || voice === 'troll' ? 'brute'
    : dead ? 'undead'
    : voice === 'slime' ? 'mage' // who stirs a cauldron
    : CLASS[card?.type?.name] || 'warrior'
  // The small ones are heard as what they are before what they do
  const small = who === 'kid' || voice === 'kid' ? 'kid' : who === 'goblin' ? 'goblin' : null
  return { kind, name: `grunt.${small || kind}${!small && who === 'woman' && kind !== 'brute' ? '.woman' : ''}`, voice: true }
}

const last = new Map() // event → the take heard last
let booked = [] // { at } of the grunts still to come or still heard, on performance.now()'s clock

const strength = (unit) => (unit.rarity === 'Legendary' ? 100 : 0) + (unit.mana || 0)

/**
 * Of the units that fall now, who is heard and how: [{ unit, name, voice, take, pitch, wait, far, … }].
 * fallen: [{ unit, wait: ms until it begins to fall, far: 0 near the player to 1 }]; what else each one
 * carries comes back with it. now: performance.now().
 */
export function criesOf(fallen, now) {
  booked = booked.filter(({ at }) => at + LONG > now)
  const order = [...fallen].sort((a, b) => strength(b.unit) - strength(a.unit) || (a.far || 0) - (b.far || 0) || (a.unit.id < b.unit.id ? -1 : 1))
  const heard = []
  for (const one of order) {
    const due = now + (one.wait || 0) + FELT
    const near = booked.filter(({ at }) => Math.abs(at - due) < LONG).sort((a, b) => a.at - b.at)
    if (near.length >= MOST) continue
    const at = near.reduce((time, other) => (Math.abs(other.at - time) < APART ? other.at + APART : time), due)
    if (at - due > LATE) continue
    const { name, voice } = cryOf(one.unit), number = hash(String(one.unit.id))
    let take = number % TAKES
    if (last.get(name) === take) take = (take + 1) % TAKES // never the same one twice in a row, so never at once
    last.set(name, take)
    booked.push({ at })
    heard.push({ ...one, name, voice, take, pitch: 1 + PITCH * (((number >>> 8) % 201) / 100 - 1), wait: at - now })
  }
  return heard
}

/** How long, in ms, whoever speaks next waits for a grunt that comes `wait` ms from now. */
export const untilOver = (wait) => wait + LONG * 0.8
