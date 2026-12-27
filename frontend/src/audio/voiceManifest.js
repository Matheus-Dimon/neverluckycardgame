import { CARD_OPTIONS, TOKENS } from '../utils/cards.js'
import { HEROES } from '../utils/constants.js'
import { castOf } from './casting.js'
import { CARD_LINES } from './lines/cards.js'
import { HERO_LINES } from './lines/heroes.js'

/*
 * Every line of the game, one entry per take and language: id, who says it (a card or a hero), at
 * which moment, the text, the emotion, how it is acted, the file, the language, where the recording
 * comes from and its licence. scripts/voices/csv.mjs makes from it the list the voices are generated
 * from; the build refuses a recording of public/voices that has no entry here with a licence
 * (scripts/voices/check.mjs). A line without its recording plays the CC0 cry of the character,
 * with its balloon in the player's language.
 */
export const LANGUAGES = ['pt', 'en']

/** The longest a line may last at each moment (ms): what the scores leave for it. */
export const LONGEST = { attack: 800, action: 1200, entry: 2000, death: 1500, power: 2000, hurt: 1500, low: 2000, victory: 2000, 'hero.death': 2000, school: 2000 }
export const longestFor = (speaker, trigger) => (HEROES.some(h => h.id === speaker) && trigger === 'death' ? LONGEST['hero.death'] : LONGEST[trigger.split('.')[0]] || 2000)

const EMOTION = {
  entry: ['ameaça', 'ironia'], attack: ['esforço seco'], action: ['cuidado seco'], death: ['resignação'],
  school: ['concentração fria'], power: ['confiança seca'], hurt: ['irritação contida'], low: ['calma fatalista'], victory: ['incredulidade seca'],
}
const DIRECTION = 'Voz grave e contida, séria; quem fala não percebe que foi engraçado. Sem gritar, sem rir, sem sotaque imitado.'

const ORIGIN = (voice) => `Kokoro-82M (hexgrad), voz ${voice}, gerada localmente por scripts/voices`
/** The licences a recording of a voice may have. */
export const LICENSES = ['Apache-2.0', 'CC0-1.0']

const CATALOG = new Map([...CARD_OPTIONS.P1, ...CARD_OPTIONS.P2, TOKENS.P1, TOKENS.P2].map(card => [card.id, card]))

function entriesOf(speaker, name, moments, cast, legendary) {
  return Object.entries(moments).flatMap(([trigger, takes]) => takes.flatMap((texts, n) => LANGUAGES.map((lang, l) => {
    const kind = trigger.split('.')[0]
    const emotion = legendary && kind !== 'death' ? 'ameaça sombria' : (EMOTION[kind] || ['seca'])[n % (EMOTION[kind] || ['seca']).length]
    const voice = cast[lang]
    return {
      id: `${speaker}.${trigger}.${n + 1}`,
      speaker, name, trigger, variation: n + 1, lang,
      text: texts[l],
      emotion,
      direction: `${DIRECTION} Até ${longestFor(speaker, trigger) / 1000} s.`,
      file: `voices/${lang}/${speaker}.${trigger}.${n + 1}.mp3`,
      voice, pitch: cast.pitch, speed: cast.speed, echo: cast.echo, drive: cast.drive,
      origin: ORIGIN(voice),
      license: 'Apache-2.0',
    }
  })))
}

export const VOICE_MANIFEST = [
  ...HEROES.filter(hero => HERO_LINES[hero.id]).flatMap(hero => entriesOf(hero.id, hero.name, HERO_LINES[hero.id], castOf(hero.id), false)),
  ...Object.entries(CARD_LINES).flatMap(([id, moments]) => {
    const card = CATALOG.get(id)
    return entriesOf(id, card?.name || id, moments, castOf(id, card?.voice), card?.rarity === 'Legendary')
  }),
]

/** The takes of a moment of a speaker, in the language asked: [{ id, text, file }...]. */
const index = new Map()
for (const entry of VOICE_MANIFEST) {
  const key = `${entry.speaker}|${entry.trigger}|${entry.lang}`
  if (!index.has(key)) index.set(key, [])
  index.get(key).push(entry)
}
export const takesOf = (speaker, trigger, lang) => index.get(`${speaker}|${trigger}|${lang}`) || []
