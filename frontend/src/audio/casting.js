/*
 * Who lends each character a voice: one of three Kokoro-82M voices for Portuguese (pf_dora, pm_alex,
 * pm_santa) and the best-graded English ones of the model's VOICES.md, made into many characters by
 * scripts/voices (pitch in semitones, speed, echo, drive: a little distortion). Nobody real is copied
 * or imitated. The acting is always serious, low and restrained; only the words are funny.
 *
 * By a unit's voice (utils/cards.js: what it sounds like), with the cards whose voice says nothing
 * of who they are set apart.
 */
const PT = { f: 'pf_dora', m: 'pm_alex', old: 'pm_santa' }
// English (VOICES.md, Kokoro-82M v1.0): the highest-graded of each kind
const EN = { f: 'af_heart', m: 'am_michael', old: 'bm_george', deep: 'am_fenrir', f2: 'bf_emma' }

const S = (pt, en, pitch, speed, { echo = 0, drive = 0, second } = {}) => ({ pt, en, pitch, speed, echo, drive, second })

/** kind: which of the base voices; the rest, how it is changed into this character. */
const V = (kind, pitch = 0, speed = 1, { echo = 0, drive = 0, en } = {}) => ({ kind, enKind: en || kind, pitch, speed, echo, drive })

export const BY_VOICE = {
  old: V('old', -1, 0.92),
  kid: V('f', 3, 1.05, { en: 'f2' }),
  man: V('m', -1, 0.97),
  woman: V('f', -1, 0.95),
  horn: V('f', -2, 0.95, { echo: 0.15 }),
  horse: V('m', -2, 0.97),
  iron: V('m', -3, 0.94, { echo: 0.25, en: 'deep' }),
  fire: V('m', -2, 0.95, { drive: 0.2 }),
  thunder: V('f', -2, 0.94, { echo: 0.3 }),
  choir: V('f', 0, 0.92, { echo: 0.45, en: 'f2' }),
  magic: V('old', -1, 0.9, { echo: 0.3 }),
  dragon: V('old', -7, 0.85, { echo: 0.3, drive: 0.3, en: 'deep' }),
  bird: V('f', 1, 1, { drive: 0.1, en: 'f2' }),
  bones: V('old', -3, 0.92, { echo: 0.2, drive: 0.15 }),
  goblin: V('m', 4, 1.12, { drive: 0.1 }),
  undead: V('old', -4, 0.88, { echo: 0.35, drive: 0.05 }),
  bug: V('f', 2, 1.05, { drive: 0.2, en: 'f2' }),
  orc: V('m', -5, 0.95, { drive: 0.3, en: 'deep' }),
  slime: V('m', -2, 0.94, { echo: 0.2, drive: 0.1 }),
  beast: V('old', -6, 0.9, { drive: 0.35, en: 'deep' }),
  troll: V('old', -6, 0.88, { drive: 0.25, en: 'deep' }),
  rock: V('old', -8, 0.85, { echo: 0.35, drive: 0.2, en: 'deep' }),
}

/** The cards whose voice would cast them wrong: a woman with an old man's voice, and so on. */
const WOMEN = new Set(['p1_013', 'p1_020', 'p1_028', 'p2_005', 'p2_008', 'p2_011', 'p2_029', 'p2_030', 'p2_035', 'p2_040', 'p2_028', 'p2_054', 'p1_005', 'p1_007', 'p1_009', 'p1_036', 'p1_038', 'p1_050', 'p1_053', 'p1_031', 'p1_006', 'p1_019', 'p1_021', 'p1_030'])
const MEN = new Set(['p1_017', 'p1_029', 'p2_009', 'p2_012', 'p2_018', 'p2_022', 'p1_039', 'p1_055'])

export const HEROES = {
  // (slow and with a room round them: each line is heard alone, and must weigh)
  MAGE: V('old', -2, 0.76, { echo: 0.22 }),
  WARRIOR: V('m', -4, 0.78, { echo: 0.18, drive: 0.08, en: 'deep' }),
  ARCHER: V('m', -1, 0.8, { echo: 0.16 }),
  // (the two of them share the one woman Portuguese has: each is a blend of her with another, as in the Story)
  PRIESTESS: S('pf_dora+pf_dora+bf_emma', 'bf_emma', -2, 0.78, { echo: 0.3 }),
  ENCHANTRESS: S('pf_dora+pf_dora+af_heart', 'af_heart', 1, 0.8, { echo: 0.2 }),
}

/*
 * John and the rivals of the Story. Kokoro has only three Portuguese voices, so theirs are blends of
 * them with others of the same model, joined by '+' (one named twice weighs twice; the first says the
 * language): eleven people, none of them with a hero's voice.
 * second: who says every other sentence, for the twins, { pt, en, pitch }.
 */
export const STORY = {
  JOHN: S('pm_alex+pm_alex+am_puck', 'am_puck', 1, 0.84, { echo: 0.12 }), // sixteen, and stubborn
  TEO: S('pm_alex+am_echo', 'am_echo', 0, 0.82, { echo: 0.4 }), // from under the water
  DUDA: S('pf_dora+pf_dora+af_bella', 'af_bella', 2, 0.84, { echo: 0.12 }),
  RAFA: S('pm_santa+pm_santa+bm_fable', 'bm_fable', 0, 0.74, { echo: 0.26 }), // in a church
  SONIA: S('pf_dora+bf_isabella', 'bf_isabella', -3, 0.8, { echo: 0.14, drive: 0.12 }), // wine and forty years of it
  ACASO: S('pm_santa+pm_santa+pm_alex', 'bm_lewis', 1, 0.86, { echo: 0.2, drive: 0.1 }),
  FORTUNA: S('pf_dora+af_nicole', 'af_nicole', -1, 0.76, { echo: 0.42 }), // almost a whisper
  BARAO: S('pm_santa+pm_alex', 'am_onyx', -5, 0.72, { echo: 0.12, drive: 0.06 }),
  TREVO: S('pm_alex+pm_alex+af_sky', 'am_puck+af_sky', 3, 0.8, { echo: 0.14, second: { pt: 'pf_dora+pf_dora+am_puck', en: 'bf_emma+am_puck', pitch: 1 } }),
  VITOR: S('pm_alex+am_fenrir', 'bm_daniel', -1, 0.86, { echo: 0.28 }), // inside a helm
  FORTUNATO: S('pm_santa+bm_george', 'bm_george', -4, 0.7, { echo: 0.32 }), // in no hurry for 77 years
}

/** The announcer of the menu: lower and slower than any hero, in a hall of stone (hall: how much of it is heard). */
export const NARRATOR = { ...S('pm_alex', 'am_onyx+bm_george', -6, 0.72, { echo: 0.12, drive: 0.03 }), hall: 0.25 }

/** How a speaker sounds: { pt, en, pitch, speed, echo, drive, second? } (pt and en: the model's voices). */
export function castOf(speaker, voice) {
  if (STORY[speaker]) return STORY[speaker]
  if (speaker === 'NARRATOR') return NARRATOR
  if (HEROES[speaker]?.pt) return HEROES[speaker]
  let cast = HEROES[speaker] || BY_VOICE[voice] || BY_VOICE.man
  if (WOMEN.has(speaker) && cast.kind !== 'f') cast = { ...cast, kind: 'f', enKind: cast.enKind === 'deep' ? 'f2' : 'f', pitch: Math.max(-3, cast.pitch + 2) }
  if (MEN.has(speaker) && cast.kind === 'f') cast = { ...cast, kind: 'm', enKind: 'm' }
  return { pt: PT[cast.kind], en: EN[cast.enKind] || EN[cast.kind] || EN.m, pitch: cast.pitch, speed: cast.speed, echo: cast.echo, drive: cast.drive }
}
