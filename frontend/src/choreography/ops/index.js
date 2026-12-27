import { CARD_OPS } from './card.js'
import { impact, launch } from './legacy.js'
import { FX_OPS } from './fx.js'
import { CAMERA_OPS } from './camera.js'
import { SFX_OPS, VOICE_OPS } from './sound.js'
import { DEATH_CARD_OPS, DEATH_FX_OPS } from './death.js'

/**
 * What each op of each track does: (entry, scene, run) → nothing, or a tween that plays at the
 * score's speed. An op that is not in its track is looked for in `any` (a score may keep a sound or
 * a darkening among its effects, at the time they go together); one that is nowhere is skipped.
 */
export const OPS = {
  card: { ...CARD_OPS, ...DEATH_CARD_OPS },
  vfx: { 'legacy.launch': launch, 'legacy.impact': impact, ...FX_OPS, ...DEATH_FX_OPS },
  hologram: {},
  camera: CAMERA_OPS,
  sfx: SFX_OPS,
  voice: VOICE_OPS,
  subtitle: {},
}
OPS.any = Object.assign({}, ...Object.values(OPS))
