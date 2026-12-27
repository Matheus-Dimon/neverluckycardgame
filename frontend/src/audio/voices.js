import { sfx } from '../utils/sfx.js'
import { combatSettings } from '../choreography/settings.js'
import { longestFor, takesOf } from './voiceManifest.js'

/*
 * Who speaks, which take and over whom. The line chosen depends only on what happened (the match,
 * who, at which moment, on which turn), never on chance: online both players hear the same take, each
 * in their own language. A take never comes twice in a row for the same character and moment.
 *
 * At most two voices at once, by priority: a hero's death, a spell, an entry, a card's death, a blow.
 * A line without its recording (not generated yet, no network) plays the character's CC0 cry and
 * shows its balloon, in the player's language: languages are never mixed.
 *
 * The recordings are in public/voices/<lang>/, with a hash in the name (scripts/voices); index.json
 * says which file each line has. Only the language in use is fetched, and only the lines of the
 * heroes and cards of the match ahead of time (prepare); any other when first needed.
 */
export const PRIORITY = { 'hero.death': 5, spell: 4, entry: 3, death: 2, attack: 1, action: 1, other: 2 }
const MAX_AT_ONCE = 2
const BASE = `${import.meta.env?.BASE_URL || '/'}voices/`

/** 32-bit FNV-1a: the same number for the same words, on any machine. */
export function hash(text) {
  let h = 0x811c9dc5
  for (let i = 0; i < text.length; i++) { h ^= text.charCodeAt(i); h = Math.imul(h, 0x01000193) >>> 0 }
  return h >>> 0
}

/** The catalog id of a unit on the board ('p1_012_xy' → 'p1_012'); a hero's id stays as it is. */
export const speakerOf = (id) => String(id || '').match(/^p[12]_(?:\d{3}|t\d{2})/)?.[0] || id

/** A hero's id is in capitals (MAGE); a card's is not (p1_012). */
const isHero = (speaker) => /^[A-Z]+$/.test(String(speaker || ''))

const gameLanguage = () => (typeof document !== 'undefined' && document.documentElement.lang?.startsWith('en') ? 'en' : 'pt')

const indexes = {} // lang → Promise<{ id: file }>
function indexOf(lang) {
  indexes[lang] ||= fetch(`${BASE}${lang}/index.json`).then(answer => (answer.ok ? answer.json() : {})).catch(() => { delete indexes[lang]; return {} })
  return indexes[lang]
}

const last = new Map() // speaker|trigger → the take heard last
const speaking = [] // { priority, stop, until }
const listeners = new Set()

/**
 * The take of a moment: { take, n } or null. seed: the words that make the choice (the same on both
 * screens). The take heard last for this character and moment is skipped.
 */
export function chooseTake(speaker, trigger, lang, seed) {
  const takes = takesOf(speaker, trigger, lang)
  if (!takes.length) return null
  let n = hash(`${seed}|${speaker}|${trigger}`) % takes.length
  const key = `${speaker}|${trigger}`
  if (takes.length > 1 && last.get(key) === n) n = (n + 1) % takes.length
  last.set(key, n)
  return { take: takes[n], n }
}

/** Whether a blow is told this time (about 40% by default): the same answer on both screens. */
export const talksNow = (seed) => (hash(`${seed}|talk`) % 1000) / 1000 < combatSettings.talk

function roomFor(priority) {
  const now = performance.now()
  for (let i = speaking.length - 1; i >= 0; i--) if (speaking[i].until < now) speaking.splice(i, 1)
  if (speaking.length < MAX_AT_ONCE) return true
  const least = speaking.reduce((a, b) => (b.priority < a.priority ? b : a))
  if (least.priority >= priority) return false
  least.stop()
  speaking.splice(speaking.indexOf(least), 1)
  return true
}

/**
 * A character says its line. speaker: a catalog id (p1_001) or a hero (MAGE); trigger: entry,
 * attack, action, death, power, school.<school>, hurt, low, victory. at: who speaks on the board
 * ('card:<id>' or 'hero:<player1|player2>'), for the balloon. seed: what happened, in words.
 * cry: what plays when the line has no recording (a name of sfxRecipes.js). Never throws.
 */
export async function say({ speaker, trigger, at, seed = '', cry = null, kind = trigger, always = false }) {
  try {
    if (!isHero(speaker)) return // only the heroes speak: a card says nothing, cry and balloon included
    if (combatSettings.talk === 0 && !always) return
    const priority = PRIORITY[trigger === 'death' ? 'hero.death' : kind] ?? PRIORITY.other
    if (!roomFor(priority)) return
    const voiceLang = combatSettings.voiceLanguage(gameLanguage())
    const chosen = chooseTake(speaker, trigger, voiceLang, seed)
    if (!chosen) { if (cry) sfx.play(cry); return }
    // The balloon is in the player's language, the voice in the one chosen for the voices
    const shown = takesOf(speaker, trigger, gameLanguage())[chosen.n] || chosen.take
    const limit = longestFor(speaker, trigger)
    const slot = { priority, stop: () => {}, until: performance.now() + limit }
    speaking.push(slot)
    const index = await indexOf(voiceLang)
    const file = index[chosen.take.id]
    const line = file ? await sfx.line(`${BASE}${voiceLang}/${file}`) : null
    if (line) slot.stop = line.stop
    else if (cry) sfx.play(cry)
    const ms = Math.min(limit, line ? line.duration * 1000 + 400 : 600 + shown.text.length * 45)
    slot.until = performance.now() + ms
    if (combatSettings.subtitles) listeners.forEach(listener => listener({ at, text: shown.text, ms, priority }))
  } catch (error) {
    console.error('Voice not played:', error)
  }
}

/** Fetches ahead the lines of the heroes and cards of a match, in the language of the voices. */
export async function prepare(speakers) {
  try {
    const lang = combatSettings.voiceLanguage(gameLanguage())
    const index = await indexOf(lang)
    const urls = [...new Set(speakers.map(speakerOf))].filter(isHero).flatMap(speaker => Object.keys(index).filter(id => id.startsWith(`${speaker}.`)).map(id => `${BASE}${lang}/${index[id]}`))
    sfx.preload(urls)
  } catch { /* they come when first needed */ }
}

export const voices = {
  say, prepare, chooseTake, talksNow,
  /** Each balloon to show: { at, text, ms, priority }. */
  onLine(listener) { listeners.add(listener); return () => listeners.delete(listener) },
}
