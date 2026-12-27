/*
 * The player's choices about how the fights are shown, kept on the device: the speed of the
 * animations, the shake of the board, the speech balloons, how often the cards speak and in which
 * language the voices are. None of it changes a result: only how long the screen takes to show it.
 */
const KEY = 'neverlucky.combat'

/** Speed: normal or fast. Talk: how often a card speaks when it strikes (always, normal, rare, never). */
export const SPEEDS = { normal: 1, fast: 1.5 }
export const TALK = { always: 1, normal: 0.4, rare: 0.15, never: 0 }
export const VOICE_LANGUAGES = ['game', 'pt', 'en']

const DEFAULTS = { speed: 'normal', shake: true, subtitles: true, talk: 'normal', voiceLanguage: 'game' }

function read() {
  try { return { ...DEFAULTS, ...JSON.parse(localStorage.getItem(KEY)) } } catch { return { ...DEFAULTS } }
}

let current = read()
const listeners = new Set()

export const combatSettings = {
  get all() { return current },
  /** How much faster than written the scores play (1 or 1.5). */
  get timeScale() { return SPEEDS[current.speed] || 1 },
  get shake() { return current.shake !== false },
  get subtitles() { return current.subtitles !== false },
  /** The chance a card speaks as it strikes (entries, deaths and the heroes always do, unless never). */
  get talk() { return TALK[current.talk] ?? TALK.normal },
  /** The language of the voices, given the game's. */
  voiceLanguage(gameLanguage) {
    return current.voiceLanguage === 'pt' || current.voiceLanguage === 'en' ? current.voiceLanguage : gameLanguage === 'en' ? 'en' : 'pt'
  },
  set(change) {
    current = { ...current, ...change }
    try { localStorage.setItem(KEY, JSON.stringify(current)) } catch { /* private mode: for this visit only */ }
    listeners.forEach(listener => listener(current))
  },
  subscribe(listener) {
    listeners.add(listener)
    return () => listeners.delete(listener)
  },
}
