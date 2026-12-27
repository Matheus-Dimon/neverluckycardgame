import { gsap } from 'gsap'
import { sceneOf } from './scene.js'
import { face } from './ops/card.js'
import { heroSpot } from '../utils/combatAnimation.js'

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
  /** A unit of the board dies (target), and then comes back: the studio only shows it. */
  death(cue, { target }) {
    if (!target?.startsWith('card:')) return null
    const id = target.slice(5)
    // The wrapper the board keeps while a card leaves (the one the death ops mark), not the card inside
    const el = document.querySelector(`.lane-cards [data-card-id="${CSS.escape(id)}"]`)
    if (!el) return null
    const box = el.getBoundingClientRect()
    const restore = () => {
      el.classList.remove('is-dying', 'is-petrifying')
      delete el.dataset.death
      gsap.set(face(el), { clearProps: 'all' })
    }
    return { scene: { id, key: target, place: { x: box.left + box.width / 2, y: box.top + box.height / 2, h: box.height } }, restore }
  },
  /** A spell or power without a target, at player1's hero. */
  cast(cue, { school, damage }) {
    const el = heroSpot('player1')
    if (!el) return null
    const box = el.getBoundingClientRect()
    const place = { x: box.left + box.width / 2, y: box.top + box.height / 2, h: box.height, w: box.width }
    return { scene: { from: place, to: place, ends: [{ at: place, h: box.height, key: 'hero:player1' }], caster: 'player1', school, damage: Number(damage) || 0, angle: -Math.PI / 2 }, restore: null }
  },
}
