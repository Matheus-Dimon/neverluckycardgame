import { sfx } from '../../utils/sfx.js'
import { voices, speakerOf, talksNow } from '../../audio/voices.js'
import { match } from '../match.js'
import { tierOf } from './fx.js'

/*
 * The sound of a score: a recipe of sfxRecipes.js at its time (sfx.play), and a line said by whoever
 * acts in it (say). A unit's blow is told only some of the time (gate: the talk setting), the same
 * time on both screens; a hero always says its spells and powers.
 */

/** A recipe; volume as one number or [light, medium, heavy]. */
function play({ params: p = {} }, scene) {
  const volume = Array.isArray(p.volume) ? p.volume[tierOf(scene.damage)] : p.volume ?? 1
  sfx.play(p.name, { volume })
}

/** Who acts in a scene: a hero (by the side that casts) or a unit (by its id on the board). */
function speakerIn(scene, hero) {
  if (hero) {
    const side = scene.caster || scene.side
    const id = match.heroes[side]
    return id ? { speaker: id, at: `hero:${side}` } : null
  }
  const id = scene.id || scene.animation?.attackerId || scene.animation?.actorId || scene.animation?.holo?.attackerId
  return id ? { speaker: speakerOf(id), at: `card:${id}`, id } : null
}

/** A line, by trigger: attack, action, entry, death, power, school.<school>. */
function say({ params: p = {} }, scene) {
  const who = speakerIn(scene, p.hero)
  if (!who) return
  const seed = `${match.turn}|${who.id || who.at}|${p.trigger}|${scene.animation?.targets?.join(',') || ''}`
  if (p.gate && !talksNow(seed)) return
  const kind = p.trigger.startsWith('school.') || p.trigger === 'power' ? 'spell' : p.trigger
  voices.say({ speaker: who.speaker, trigger: p.trigger, at: who.at, seed, kind, always: !!p.hero })
}

export const SFX_OPS = { 'sfx.play': play }
export const VOICE_OPS = { say }
