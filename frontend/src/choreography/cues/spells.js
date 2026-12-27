import { E, cue, table } from './util.js'

/*
 * The magic, in four acts: the casting (a circle at the caster), the crescendo (the element gathers),
 * the climax (at the impact) and what is left after. Each school has its own shape and its own
 * motion, so that they are told apart in black and white:
 *   fire       a spiral that tightens and bursts; embers and a scorch on the floor
 *   ice        crystals grow out of the floor, a short silence, and they shatter
 *   lightning  the scene darkens; a branching bolt from above; the light lingers
 *   holy       columns of light and rings that rise; a cure goes up, never down
 *   shadow     the scene is drawn into one point and given back
 *   nature     roots run along the board to the target
 *   arcane     a circle in layers, with runes of its own, that close in
 * Lengths: short (the spells of 1 to 3 mana, played often: 1.2 s at most), normal, and long, for a
 * legendary spell the first time in a match (its name on the screen and the scene framed for it).
 */
export const SCHOOLS = ['fire', 'ice', 'lightning', 'holy', 'shadow', 'nature', 'arcane']

/** The four acts of a school around the impact I; k: how big (short 0.8, normal 1, long 1.3). */
function acts(school, I, k, total, { castAt = 0 } = {}) {
  const gather = Math.max(castAt + 80, I - 420)
  const list = [
    E(castAt, 'spell.circle', { school, size: 0.8 * k }, Math.min(600, I - castAt)),
    E(gather, `spell.${school}.gather`, { size: k }, I - gather),
    E(I, `spell.${school}.climax`, { size: k }, 360),
    E(I + 120, `spell.${school}.residue`, { size: k }, Math.min(300, total - I - 120)),
  ]
  if (school === 'lightning') list.push(E(Math.max(0, I - 300), 'camera.dim', { depth: 0.55 }, 520))
  if (school === 'shadow') list.push(E(Math.max(0, I - 200), 'camera.dim', { depth: 0.4 }, 420))
  return list
}

const LENGTHS = {
  short: { impact: 800, total: 1200, k: 0.8 },
  normal: { impact: 900, total: 1500, k: 1 },
  long: { impact: 1500, total: 2400, k: 1.3 },
}

/** A spell on its way to a target, as power.cast was (the hero leans and lets go), with its acts. */
const aimed = (school, length) => {
  const { impact, total, k } = LENGTHS[length]
  const vfx = [E(0, 'legacy.launch'), E(impact, 'legacy.impact'), ...acts(school, impact, k, total)]
  const camera = length === 'long' ? [E(0, 'camera.dim', { depth: 0.72 }, impact + 300), E(80, 'camera.title', null, impact + 200), E(impact, 'camera.flash', { alpha: 0.28 }, 300)] : []
  return cue(`spell.${school}.${length}`, impact, total, {
    card: [E(0, 'castPose', { castMs: 280, home: 250 }, 530)],
    vfx,
    camera,
    voice: [E(0, 'say', { trigger: `school.${school}`, hero: true })],
  }, { releaseMs: 280 })
}

/** A spell without a target, cast where the hero stands: at the hero, or over the side it falls on. */
const unaimed = (school) => cue(`spell.${school}.cast`, 520, 1150, {
  vfx: acts(school, 520, 0.85, 1150),
  voice: [E(0, 'say', { trigger: `school.${school}`, hero: true })],
})

/** A hero's power with a target: power.cast and the acts of its school; the hero says the power's line. */
const power = (school) => cue(`power.${school}`, 800, 1250, {
  card: [E(0, 'castPose', { castMs: 280, home: 250 }, 530)],
  vfx: [E(0, 'legacy.launch'), E(800, 'legacy.impact'), ...acts(school, 800, 0.9, 1250)],
  voice: [E(0, 'say', { trigger: 'power', hero: true })],
}, { releaseMs: 280 })

/** A hero's power without a target: the acts at the hero (or over the enemy side), and the line. */
const powerUnaimed = (school) => cue(`power.${school}-cast`, 520, 1150, {
  vfx: acts(school, 520, 0.85, 1150),
  voice: [E(0, 'say', { trigger: 'power', hero: true })],
})

export const SPELLS = table(
  ...SCHOOLS.flatMap(school => [aimed(school, 'short'), aimed(school, 'normal'), aimed(school, 'long'), unaimed(school), power(school), powerUnaimed(school)]),
)
