/*
 * The announcer says the name of the game when the player comes to the menu, once for each time they log in
 * (or open the game already logged in): never again on the way back from another screen, never in a match.
 * Nothing waits for it. It is on the voices' channel, under the heroes' lines: muted there, it is not heard.
 * A browser that allows no sound before the first touch gets it at that touch, if it leaves the player in the
 * menu; if it takes them elsewhere, it is let go of in silence.
 */
import { combatSettings } from '../choreography/settings.js'
import { sfx } from '../utils/sfx.js'

const KEY = 'neverlucky.welcomed', LINE = 'NARRATOR.welcome.1'
const VOLUME = 0.75 // of a hero's line
const AFTER_MS = 700 // the menu is seen first
const LATE_MS = 2500 // it has to arrive within this, or it is not said
const WAKES_MS = 1200 // how long the sound may take to start after the first touch
const GESTURES = ['pointerup', 'keydown']

/* A login takes the mark away (authAPI.login), whatever the way out of the last one was: the menu, the portal, a session that expired */
let said = false // only where there is no storage: until the page closes
const spent = () => { try { return !!sessionStorage.getItem(KEY) || said } catch { return said } }
const spend = () => { try { sessionStorage.setItem(KEY, '1') } catch { said = true } }
/** Who logs out hears it again when they come back. */
export function forgetWelcome() { said = false; try { sessionStorage.removeItem(KEY) } catch { /* the same */ } }

const wait = (ms) => new Promise(done => setTimeout(done, ms))
async function fileOf(lang) {
  const base = `${import.meta.env?.BASE_URL || '/'}voices/${lang}/`
  const answer = await fetch(`${base}index.json`)
  const file = answer.ok && (await answer.json())[LINE]
  return file ? base + file : null
}

/** The player is in the menu, in that language ('pt' | 'en'). Returns what to call when they leave it. Never throws. */
export function welcome(language) {
  if (spent()) return () => {}
  let here = true, line = null
  const url = fileOf(combatSettings.voiceLanguage(language)).catch(() => null)
  url.then(found => { if (found && here) sfx.preload([found]) })
  const say = async () => {
    if (!here || spent()) return
    spend()
    const found = await url
    if (!here || !found) return
    line = await sfx.line(found, { volume: VOLUME, timeout: LATE_MS })
    if (!here) line?.stop()
  }
  const touched = async () => {
    deaf()
    for (let ms = 0; here && !sfx.ready && ms < WAKES_MS; ms += 60) await wait(60)
    // (the touch may be on its way to another screen)
    await wait(700)
    if (here && sfx.ready) say()
    else spend()
  }
  const deaf = () => GESTURES.forEach(gesture => window.removeEventListener(gesture, touched, true))
  const timer = setTimeout(() => {
    if (sfx.ready) say()
    else GESTURES.forEach(gesture => window.addEventListener(gesture, touched, true))
  }, AFTER_MS)
  return () => { here = false; clearTimeout(timer); deaf(); line?.stop() }
}
