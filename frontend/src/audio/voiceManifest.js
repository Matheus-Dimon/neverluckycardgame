import { HEROES } from '../utils/constants.js'
import { castOf } from './casting.js'
import { HERO_LINES } from './lines/heroes.js'
import { STORY_LINES } from './lines/story.js'
import { GRUNTS } from './lines/grunts.js'
import { NARRATOR_LINES } from './lines/narrator.js'
import { CHAPTERS, chapterRival } from '../utils/story.js'

/*
 * Every line of the game, one entry per take and language: id, who says it (a card or a hero), at
 * which moment, the text, the emotion, how it is acted, the file, the language, where the recording
 * comes from and its licence. scripts/voices/csv.mjs makes from it the list the voices are generated
 * from; the build refuses a recording of public/voices that has no entry here with a licence
 * (scripts/voices/check.mjs). A line without its recording plays the CC0 cry of the character,
 * with its balloon in the player's language. Only the heroes speak, and John and his rivals in the
 * Story: the cards' lines were taken out on 2026-12-27, at the owner's word. Out of the matches, the
 * announcer of the menu.
 */
export const LANGUAGES = ['pt', 'en']

/** The longest a recording may last at each moment (ms). They are slow on purpose: nothing of the match waits for them. */
export const LONGEST = { start: 5000, turn: 4200, pass: 4200, death: 5000, victory: 5000, fall: 900, welcome: 8000 }
export const longestFor = (speaker, trigger) => LONGEST[trigger] || 4200

const EMOTION = { start: ['ameaça solene'], turn: ['decisão fria'], pass: ['desafio calmo'], death: ['resignação'], victory: ['incredulidade seca'], welcome: ['anúncio sombrio'] }
const DIRECTION = 'Voz grave, lenta e pesada, com pausa em cada ponto, séria; quem fala não percebe que foi engraçado. Sem gritar, sem rir, sem sotaque imitado.'

const ORIGIN = (voice) => `Kokoro-82M (hexgrad), voz ${voice}, gerada localmente por scripts/voices`
/** The licences a recording of a voice may have. */
export const LICENSES = ['Apache-2.0', 'CC0-1.0']

function entriesOf(speaker, name, moments, cast) {
  return Object.entries(moments).flatMap(([trigger, takes]) => takes.flatMap((texts, n) => LANGUAGES.map((lang, l) => {
    const emotion = EMOTION[trigger][n % EMOTION[trigger].length]
    const voice = cast[lang]
    return {
      id: `${speaker}.${trigger}.${n + 1}`,
      speaker, name, trigger, variation: n + 1, lang,
      text: texts[l],
      emotion,
      direction: `${DIRECTION} Até ${longestFor(speaker, trigger) / 1000} s.`,
      file: `voices/${lang}/${speaker}.${trigger}.${n + 1}.mp3`,
      voice, pitch: cast.pitch, speed: cast.speed, echo: cast.echo, drive: cast.drive,
      ...(cast.hall && { hall: cast.hall }), ...(cast.second && { second: cast.second[lang], secondPitch: cast.second.pitch }),
      origin: ORIGIN(cast.second ? `${voice} e ${cast.second[lang]}` : voice),
      license: 'Apache-2.0',
    }
  })))
}

/** The grunt of who is thrown to the floor (voices.grunt): not a line, and never with a balloon. */
const gruntsOf = (speaker, name, cast) => GRUNTS.flatMap(({ text, phonemes }, n) => LANGUAGES.map(lang => ({
  id: `${speaker}.fall.${n + 1}`,
  speaker, name, trigger: 'fall', variation: n + 1, lang, text, phonemes,
  emotion: 'dor contida',
  direction: `Um gemido curto e leve, sem palavra. Até ${LONGEST.fall / 1000} s.`,
  file: `voices/${lang}/${speaker}.fall.${n + 1}.mp3`,
  voice: cast[lang], pitch: cast.pitch, speed: cast.speed, echo: cast.echo, drive: cast.drive,
  origin: ORIGIN(cast[lang]),
  license: 'Apache-2.0',
})))

const NAMES = { JOHN: 'John', NARRATOR: 'Locutor' }
for (let n = 1; n <= CHAPTERS; n++) NAMES[chapterRival(n).portrait.toUpperCase()] = chapterRival(n).name
export const VOICE_MANIFEST = [
  ...HEROES.filter(hero => HERO_LINES[hero.id]).flatMap(hero => entriesOf(hero.id, hero.name, HERO_LINES[hero.id], castOf(hero.id))),
  ...Object.entries(STORY_LINES).flatMap(([id, lines]) => entriesOf(id, NAMES[id], lines, castOf(id))),
  ...entriesOf('NARRATOR', NAMES.NARRATOR, NARRATOR_LINES, castOf('NARRATOR')),
  ...HEROES.filter(hero => HERO_LINES[hero.id]).flatMap(hero => gruntsOf(hero.id, hero.name, castOf(hero.id))),
  ...Object.keys(STORY_LINES).flatMap(id => gruntsOf(id, NAMES[id], castOf(id))),
]

/** The takes of a moment of a speaker, in the language asked: [{ id, text, file }...]. */
const index = new Map()
for (const entry of VOICE_MANIFEST) {
  const key = `${entry.speaker}|${entry.trigger}|${entry.lang}`
  if (!index.has(key)) index.set(key, [])
  index.get(key).push(entry)
}
export const takesOf = (speaker, trigger, lang) => index.get(`${speaker}|${trigger}|${lang}`) || []
