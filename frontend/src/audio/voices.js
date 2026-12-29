import { sfx } from '../utils/sfx.js'
import { combatSettings } from '../choreography/settings.js'
import { takesOf } from './voiceManifest.js'

/*
 * What the heroes say, one line at a time: a line that comes while another is heard waits for it to end,
 * and for a breath after it; two are never heard, or shown, together. The match waits for none of them.
 * A line of a turn that could not be said while it still made sense is not said at all, so that they
 * never pile up behind a fast match; the end of the match lets go of whatever was being said.
 *
 * The line chosen depends only on what happened (who, at which moment, on which turn), never on chance:
 * online both players hear the same take, each in their own language. A take never comes twice in a row
 * for the same hero and moment. A line without its recording (no network, the voices muted) still shows
 * its balloon, in the player's language: languages are never mixed. Only the heroes speak,
 * and in the Story John and his rivals. A hero thrown to the floor also grunts (grunt): it is no line,
 * has no balloon, and gives way to whoever is speaking. So do the units that fall (cries.js): none is
 * heard over a line, and a line that comes meanwhile waits for them (speaking, cried).
 *
 * The recordings are in public/voices/<lang>/, with a hash in the name (scripts/voices); index.json
 * says which file each line has. Only the language in use is fetched, and the lines of the heroes of
 * the match ahead of time (prepare).
 */
export const BREATH = 350 // ms between the end of a line and the next one
const HOLD = 800 // ms the balloon stays after the voice has ended
const READ = { least: 1800, letter: 65 } // ms a balloon without a voice is shown for
const GRUNT = { volume: 0.8, late: 400 } // lighter than a line; ms it may take to arrive, or the fall is over
const LATE = 2000 // ms a recording has to arrive: after that the line is only read
const BASE = `${import.meta.env?.BASE_URL || '/'}voices/`

/** 32-bit FNV-1a: the same number for the same words, on any machine. */
export function hash(text) {
  let h = 0x811c9dc5
  for (let i = 0; i < text.length; i++) { h ^= text.charCodeAt(i); h = Math.imul(h, 0x01000193) >>> 0 }
  return h >>> 0
}

const gameLanguage = () => (typeof document !== 'undefined' && document.documentElement.lang?.startsWith('en') ? 'en' : 'pt')

const indexes = {} // lang → Promise<{ id: file }>
function indexOf(lang) {
  indexes[lang] ||= fetch(`${BASE}${lang}/index.json`).then(answer => (answer.ok ? answer.json() : {})).catch(() => { delete indexes[lang]; return {} })
  return indexes[lang]
}

const last = new Map() // speaker|trigger → the take heard last
const listeners = new Set()
const tell = (line) => listeners.forEach(listener => listener(line))
let waiting = [] // the lines still to be said
let current = null // the one being said: { over: a promise, cut() }

/**
 * The take of a moment: { take, n } or null. seed: the words that make the choice (the same on both
 * screens). The take heard last for this hero and moment is skipped.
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

const wait = (ms) => new Promise(done => setTimeout(done, ms))

let crying = 0 // performance.now() until which a unit that fell is still heard
/** Whether a hero is speaking, or has just been thrown to the floor: then nobody else is heard. */
export const speaking = () => !!current
/** A unit cries out as it falls, and is heard until `ms` from now: the next line waits for it. */
export const cried = (ms) => { crying = Math.max(crying, performance.now() + ms) }

/** Says one line, from its first word to the breath after it. */
async function speak({ speaker, trigger, at, seed }, mine) {
  const voiceLang = combatSettings.voiceLanguage(gameLanguage())
  const chosen = chooseTake(speaker, trigger, voiceLang, seed)
  if (!chosen) return
  const over = crying - performance.now()
  if (over > 0) await Promise.race([wait(over), mine.over])
  if (mine.done) return
  // The balloon is in the player's language, the voice in the one chosen for the voices
  const shown = takesOf(speaker, trigger, gameLanguage())[chosen.n] || chosen.take
  const file = (await indexOf(voiceLang))[chosen.take.id]
  const line = file && !mine.done ? await sfx.line(`${BASE}${voiceLang}/${file}`, { timeout: LATE }) : null
  if (mine.done) { line?.stop(); return }
  const ms = line ? line.duration * 1000 + HOLD : Math.max(READ.least, 900 + shown.text.length * READ.letter)
  if (combatSettings.subtitles) tell({ at, trigger, text: shown.text, ms })
  await Promise.race([wait(ms), mine.over])
  if (mine.done) { line?.stop(); tell(null) }
}

async function next() {
  if (current) return
  let line = null
  while (!line && waiting.length) {
    const one = waiting.shift()
    if (performance.now() - one.asked <= one.fresh) line = one
  }
  if (!line) return
  const mine = current = { done: false }
  mine.over = new Promise(done => { mine.cut = () => { mine.done = true; done() } })
  try { await speak(line, mine) } catch (error) { console.error('Voice not played:', error) }
  await wait(BREATH)
  current = null
  next()
}

/**
 * A hero (MAGE) or someone of the Story (JOHN) says a line of a moment (audio/lines) as soon as nobody else is speaking.
 * at: who speaks on the board ('hero:<player1|player2>'), for the balloon. seed: what happened, in words.
 * fresh: ms after which, still waiting, it is no longer worth saying. Never throws.
 */
export function say({ speaker, trigger, at, seed = '', fresh = Infinity }) {
  if (!speaker || !takesOf(speaker, trigger, 'pt').length) return
  waiting.push({ speaker, trigger, at, seed, fresh, asked: performance.now() })
  next()
}

let seats = {} // player1, player2 → who speaks for them in this match
/** Who sits on each side of the match: { player1, player2 }, a speaker or null. */
export const seat = (speakers) => { seats = speakers }

/** The hero of that side ('player1' | 'player2') has been thrown to the floor: a short sound of pain, unless somebody is speaking. Never throws. */
export async function grunt(key) {
  const speaker = seats[key], lang = combatSettings.voiceLanguage(gameLanguage())
  const chosen = !current && speaker && chooseTake(speaker, 'fall', lang, key)
  if (!chosen) return
  const mine = current = { done: false } // a line that comes meanwhile waits for it, as for any other
  mine.over = new Promise(done => { mine.cut = () => { mine.done = true; done() } })
  try {
    const file = (await indexOf(lang))[chosen.take.id]
    const sound = file && !mine.done ? await sfx.line(`${BASE}${lang}/${file}`, { volume: GRUNT.volume, timeout: GRUNT.late }) : null
    if (sound) await Promise.race([wait(sound.duration * 1000), mine.over])
    if (mine.done) sound?.stop()
  } catch (error) { console.error('Voice not played:', error) }
  current = null
  next()
}

/** Whatever of a turn is still waiting is not said any more: another turn has come. */
export const forgetTurns = () => { waiting = waiting.filter(line => line.fresh === Infinity) }

/** Nobody waits to speak any more, and who is speaking stops. */
export function hush() {
  waiting = []
  current?.cut()
}

/** Fetches ahead the lines of the heroes of a match, in the language of the voices. */
export async function prepare(speakers) {
  try {
    const lang = combatSettings.voiceLanguage(gameLanguage())
    const index = await indexOf(lang)
    sfx.preload([...new Set(speakers)].flatMap(speaker => Object.keys(index).filter(id => id.startsWith(`${speaker}.`)).map(id => `${BASE}${lang}/${index[id]}`)))
  } catch { /* they come when first needed */ }
}

export const voices = {
  say, seat, grunt, forgetTurns, hush, prepare, chooseTake, speaking, cried,
  /** The balloon to show, { at, trigger, text, ms }, or null when the one shown must go. */
  onLine(listener) { listeners.add(listener); return () => listeners.delete(listener) },
}
