import { CUES } from './cues/index.js'
import { cardOf } from '../vfx/traits.js'
import { CARD_LOOKS } from './cues/cards.js'

/*
 * What killed a unit, and so how it dies: first by the cause (the element of the blow or spell that
 * took its last life, a heavy blow), then by what the card is (a machine, a legendary, the undead,
 * the light's clerics), else it cracks and breaks. Only for the look: the match has decided already.
 *
 * The cause is noted as the blow lands (AnimationLayer's impact, before the result is applied) or as
 * an area spell or a power without a target is seen arriving (Board, useCauseHints). The kind of
 * death is decided once, when the card starts to leave (BattlefieldLane), and kept for the board's
 * effects (useBoardFX), so that the time the card stays and the death it plays always agree.
 */
const FRESH = 2000 // ms a cause is still the cause
const blows = new Map() // 'card:<id>' → { school, blow, damage, at }
let area = null // { school, at, lands: when it reaches them }
const decided = new Map() // card id → { cue, wait, at }

const now = () => (typeof performance !== 'undefined' ? performance.now() : Date.now())

/** A blow landed on a target: its element and how hard. */
export function noteBlow(key, { school, blow, damage, heal, angle } = {}) {
  if (!key || heal) return
  blows.set(key, { school, blow, damage, angle, at: now() })
}
/** A spell, a power or a unit coming in strikes many, of that school, and reaches them `wait` ms from now: nobody falls before. */
export function noteArea(school, wait = 0) { area = { school, at: now(), lands: now() + wait } }

const SCHOOL_DEATH = { fire: 'fire', ice: 'ice', lightning: 'lightning', shadow: 'melt', poison: 'melt', holy: 'holy', nature: 'melt' }

/** The score of a unit's death; the first of the list that exists in this build. */
export function deathCueOf(card, cause = {}) {
  const look = CARD_LOOKS[card?.id] || {}
  const byCause = cause.heavy ? 'thrown' : SCHOOL_DEATH[cause.school]
  const byType = look.death
    || (card?.rarity === 'Legendary' ? 'legendary' : null)
    || (card?.voice === 'undead' ? 'melt' : null)
    || (card?.id?.startsWith('p1_') && card?.type?.name === 'Clérigo' ? 'holy' : null)
  // A legendary keeps its own fall, whatever killed it: it is how it is remembered
  const order = card?.rarity === 'Legendary' ? [byType, byCause] : [byCause, byType]
  return [...order, 'stone'].map(kind => kind && `death.${kind}`).find(id => id && CUES[id]) || 'death.stone'
}

/** What killed this one, as far as is known. */
export function causeOf(id) {
  const blow = blows.get(`card:${id}`)
  const t = now()
  if (blow && t - blow.at < FRESH) return { school: blow.school, heavy: blow.blow === 'heavy' || (blow.damage || 0) >= 7, angle: blow.angle }
  if (area && t - area.at < FRESH) return { school: area.school }
  return {}
}

/**
 * The death of a unit that starts to leave the field: its score and how long its card must stay
 * (wait: ms until it is back from the blow it struck, or until what kills it lands; down: ms from then
 * until its body reaches the floor, for the sounds). Decided once; asked again, the same answer.
 */
export function deathOf(id, wait = 0) {
  const known = decided.get(id)
  if (known && now() - known.at < 5000) return known
  const cause = causeOf(id)
  if (area) wait = Math.max(wait, area.lands - now())
  const cue = deathCueOf(cardOf(id), cause)
  const { totalMs = 1100, params } = CUES[cue] || {}
  const death = { cue, wait, at: now(), angle: cause.angle ?? -Math.PI / 2, stays: wait + totalMs, down: params?.crumbleAt ?? totalMs * 0.5 }
  decided.set(id, death)
  if (decided.size > 60) decided.delete(decided.keys().next().value)
  return death
}
