import { sceneOf } from './scene.js'

/*
 * How the studio builds a scene for each kind of score, beside the moves (which it builds as the
 * match does). Each one: (cue, { state, unit, unitEl, target, targetEl, damage, school, cause })
 * → { scene, restore } or null. The kinds that draw on the board add theirs here.
 */
export const STUDIO_SCENES = {
  /** A move with a target, from its payload; the studio may force the school. */
  move(animation) {
    const scene = sceneOf(animation)
    scene.duration = animation.duration
    if (animation.studioSchool) scene.school = animation.studioSchool
    return scene
  },
}
