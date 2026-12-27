import { CARD_OPS } from './card.js'
import { impact, launch } from './legacy.js'

/**
 * What each op of each track does: (entry, scene, run) → nothing, or a tween that plays at the
 * score's speed. An op that is not here is skipped (an old score, a track this build does not draw).
 */
export const OPS = {
  card: CARD_OPS,
  vfx: { 'legacy.launch': launch, 'legacy.impact': impact },
  hologram: {},
  camera: {},
  sfx: {},
  voice: {},
  subtitle: {},
}
