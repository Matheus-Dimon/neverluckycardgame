import { sfx } from '../../utils/sfx.js'
import { tierOf } from './fx.js'

/*
 * The sound of a score: a recipe of sfxRecipes.js at its time. Nobody speaks in a score: what the
 * heroes say belongs to the match, not to a move (hooks/useMatchVoices.js).
 */

/** A recipe; volume as one number or [light, medium, heavy]. */
function play({ params: p = {} }, scene) {
  const volume = Array.isArray(p.volume) ? p.volume[tierOf(scene.damage)] : p.volume ?? 1
  sfx.play(p.name, { volume })
}

export const SFX_OPS = { 'sfx.play': play }
