/*
 * Who each figure of the field is, as a throat: a woman, a man, a kid, a goblin, a beast, one of the
 * dead, or nobody (stone and bronze have none). From the roster of the 3D figures, which is who the art
 * shows, never from the class or the name of the card. The match reads the table made of it
 * (src/audio/throats.js), so that it need not load the models to know how a unit falls.
 *
 * npm run sounds -- --events writes the table; tests/cries.test.mjs fails when it is not the roster's.
 */
import { writeFileSync } from 'node:fs'

const SHRILL = ['spider', 'moth', 'raven', 'phoenix'] // they hiss and shriek; the others snarl
const DEAD = ['bone', 'corpse', 'rot'] // skins

/** The throat of one line of the roster, in a word or two. */
export function throatOf(figure) {
  if (figure.rider) return throatOf(figure.rider) // it is who rides that cries out
  if (figure.beast === 'golem' || figure.skin === 'stone') return 'none'
  if (figure.beast || figure.head === 'wolf') return SHRILL.includes(figure.beast) ? 'shrill beast' : 'beast'
  const who = figure.she || figure.build === 'woman' ? 'woman' : ['kid', 'goblin'].includes(figure.build) ? figure.build : 'man'
  return figure.headless || figure.face?.skull || figure.arch === 'ghost' || DEAD.includes(figure.skin) ? `dead ${who}` : who
}

export const throatsOf = (roster) => Object.fromEntries(Object.keys(roster).filter(key => /^p[12]_/.test(key)).sort().map(key => [key, throatOf(roster[key])]))

export function writeThroats(roster) {
  writeFileSync(new URL('../../src/audio/throats.js', import.meta.url), [
    '// Made by "npm run sounds -- --events" (scripts/sound/throats.mjs) from the roster of the figures: the throat each one has.',
    'export const THROATS = {', ...Object.entries(throatsOf(roster)).map(([key, throat]) => `  ${key}: '${throat}',`), '}', '',
  ].join('\n'))
}
