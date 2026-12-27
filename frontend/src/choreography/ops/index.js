import { CARD_OPS } from './card.js'
import { impact, launch } from './legacy.js'
import { FX_OPS } from './fx.js'
import { CAMERA_OPS } from './camera.js'
import { SFX_OPS, VOICE_OPS } from './sound.js'
import { DEATH_CARD_OPS, DEATH_FX_OPS } from './death.js'
import { quality } from '../../utils/quality.js'

/**
 * What each op of each track does: (entry, scene, run) → nothing, or a tween that plays at the
 * score's speed. An op that is not in its track is looked for in `any` (a score may keep a sound or
 * a darkening among its effects, at the time they go together); one that is nowhere is skipped.
 */
/*
 * What only adorns: on the slowest devices (quality level 2) these are not drawn, and a blow, a spell
 * or a death keeps what tells it apart (the contact, the climax, the card's own motion, the crumbling).
 */
const FLOURISH = /^(slash\.seal|crush\.shadow|thrust\.line|shot\.(charge|recoil|mist)|impact\.ring|claw\.tear|arcane\.charge|shadow\.veil|lethal\.burst|spell\.circle|spell\.[a-z]+\.(gather|residue)|die\.(crystals|arcs|drip|flames|smoke|dust))$/
const lite = (ops) => Object.fromEntries(Object.entries(ops).map(([name, op]) => [name, FLOURISH.test(name) ? (entry, scene, run) => (quality.level >= 2 ? null : op(entry, scene, run)) : op]))

export const OPS = {
  card: { ...CARD_OPS, ...DEATH_CARD_OPS },
  vfx: { 'legacy.launch': launch, 'legacy.impact': impact, ...lite(FX_OPS), ...lite(DEATH_FX_OPS) },
  hologram: {},
  camera: CAMERA_OPS,
  sfx: SFX_OPS,
  voice: VOICE_OPS,
  subtitle: {},
}
OPS.any = Object.assign({}, ...Object.values(OPS))
