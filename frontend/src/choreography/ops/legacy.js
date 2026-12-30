import { combatFX } from '../../vfx/combat.js'
import { spellFX } from '../../components/SpellFX.js'
import { strikeSounds } from '../../hooks/useMatchSounds.js'
import { tremble } from '../../utils/heroMotion.js'
import { holograms } from '../../holograms/index.js'
import { recoil } from '../../utils/combatAnimation.js'
import { materialOf, schoolOfShot } from '../../vfx/traits.js'
import { combatSettings } from '../settings.js'
import { noteBlow } from '../causes.js'

/*
 * What AnimationLayer drew before the scores, unchanged: the gesture of the hologram or the hero,
 * what flies and the anticipation (launch, at 0), and the contact, the recoil, the shake and the
 * number (impact, at impactMs). The archetypes are drawn over these.
 */

export function launch(entry, scene, run) {
  // An archetype that draws its own anticipation (the crush rises first) says so in its entry
  if (entry.params?.ownAnticipation) scene.ownAnticipation = true
  // A magic that no hand throws (vfx/wonders.js): the gesture is the same, and it comes from where it comes
  const own = !!entry.params?.ownFlight
  if (own) scene.ownImpact = true
  // In real time: the player may have asked for faster fights
  const duration = scene.duration / run.speed
  const { animation, ends, projectile, isHeal, school, blow, damage, angle, start: s, end: e } = scene
  const sx = scene.from.x, sy = scene.from.y, ex = scene.to.x, ey = scene.to.y
  // The hero's hologram casts it: the gesture first, and the spell leaves the hand in time to land
  // when it would have landed anyway (the move has already gone: nothing waits for this)
  const leaves = animation.heroCast
    ? holograms.cast({ key: animation.caster, ...animation.heroCast, to: ends, duration, heal: isHeal, damage, drawn: !own && !!projectile })
    : null
  let thrown = null
  // A unit with a hologram: the hologram walks, shoots or casts, and lands its blow on time
  const shown = animation.holo && holograms.act({
    ...animation.holo,
    targetId: animation.holo.targetId || (ends[0].key?.startsWith('hero:') ? ends[0].key : null),
    to: { x: ex, y: ey }, duration, damage,
    // What it lets go is drawn here, with the rest: its arrow, or the element it is made of
    shoot: ({ from, to, flight, over }) => !own && combatFX.projectile(from, to, thrown ? 'spark' : projectile, duration, null, { flight, over, school: thrown || school, size: ends[0].h }),
  })
  const cue = shown || (leaves !== null ? holograms.cueOf(`hero:${animation.caster}`) : null) // when it lets go and from where, or its leap
  thrown = shown && !isHeal ? schoolOfShot(shown.shot) : null // a creature's breath or web, not an arrow
  // What flies leaves with the gesture, for the ear too
  if (leaves !== null || shown?.release) animation.launchDelay = Math.max(animation.launchDelay || 0, leaves ?? shown.release)

  strikeSounds.launch(animation)

  // A power of a hero wearing a look from the shop: its light gathers, flies and bursts
  const caster = animation.heroPowerEffect && spellFX.has(animation.caster) ? animation.caster : null
  if (caster) spellFX.cast(caster, sx, sy)

  // The projectile leaves at once (or once the bow is drawn) and is in the air until the very instant the blow lands
  const proj = shown || own ? null : projectile
  const launchAt = Math.max(0, Math.min((animation.launchDelay || 0) / run.speed, duration - 150))
  const hand = cue?.hand || { x: sx, y: sy }
  const weapon = animation.heroCast ? holograms.weaponOf(animation.caster) : null // the giant one they wear: what it lets go has its tail
  const fly = () => { const from = (weapon && cue?.hand) || hand; for (const end of ends) combatFX.projectile(from, end.at, proj, duration, caster, { flight: duration - launchAt, school, size: end.h, weapon }) }
  const launched = proj && launchAt > 0 ? setTimeout(fly, launchAt) : null
  if (proj && !launched) fly()
  // Anticipation: the bow is drawn, the element gathers in the hand, or the lunge (and the jaws) comes before the hit
  const mark = ends[0].at
  // Which way a shot goes at each end of its flight (a hologram's goes over a low arc): 1 as it leaves, -1 as it lands
  const wayOf = (to, end) => Math.atan2(to.y - hand.y - end * Math.PI * (shown?.over || 0), to.x - hand.x)
  if (projectile === 'arrow' && !thrown) {
    if (launchAt > 100) combatFX.tense(hand.x, hand.y, s.height, wayOf(mark, 1), launchAt / 1000)
  } else if (projectile && projectile !== 'stone' && launchAt > 100) combatFX.gather(thrown || school, hand.x, hand.y, s.height, launchAt / 1000)
  if (!projectile && !isHeal && !scene.ownAnticipation) combatFX.anticipate(blow, mark.x, mark.y, e.height, angle, duration / 1000, { foot: { x: sx, y: sy + s.height * 0.42 }, jump: cue?.jump, run: cue?.run })

  Object.assign(scene, { shown, thrown, caster, hand, wayOf, launched })
}

export function impact(entry, scene) {
  const { animation, ends, projectile, isHeal, isFire, curses, blesses, school, blow, damage, angle } = scene
  // What killed it, if this kills it: noted before the result arrives (causes.js)
  for (const { key } of ends) noteBlow(key, { school: projectile || animation.heroPowerEffect ? school : null, blow, damage, heal: isHeal, angle })
  if (!scene.wayOf) return // the launch failed: the result still comes, without its picture
  const { shown, thrown, caster, wayOf } = scene
  const impactKind = curses ? 'curse' : blesses ? 'magic' : isHeal ? 'heal' : isFire ? 'fire' : projectile === 'spark' || thrown ? 'magic' : 'strike'
  strikeSounds.impact(animation)
  const share = ends.length > 1 ? (projectile === 'arrow' ? 0.5 : 0.8) : projectile === 'arrow' ? 0.75 : 1 // two arrows share the light of one blow
  for (const { at, h, key } of ends) {
    // An archetype that draws its own contact leaves only the sparks of the material here
    if (scene.ownImpact) combatFX.struck = performance.now()
    if (!scene.ownImpact) {
      combatFX.impact(at.x, at.y, impactKind, h, {
        school: thrown || school, blow, angle: projectile === 'arrow' ? wayOf(at, -1) : angle, damage, material: materialOf(key),
        power: ends.length > 1 ? 0.8 : blesses ? 0.75 : animation.heroPowerEffect === 'destroy' ? 1.2 : thrown ? Math.min(1.05, 0.65 + damage * 0.045) : 1,
      })
    }
    if (caster) spellFX.impact(caster, at.x, at.y, { heal: isHeal, thin: projectile === 'arrow', scale: share })
    if (key?.startsWith('hero:') && !shown) holograms.hurt(key.slice(5), isHeal)
    if (isHeal) continue
    // A card without a hologram is thrown back; a hero and a hologram shake (the figure reacts itself)
    if (key?.startsWith('card:') && !holograms.has(key.slice(5))) recoil(key, angle, damage)
    else tremble(key, isFire || !projectile ? 6 : 4)
  }
  // The board gives way along the blow, more for a harder one
  if (!isHeal && combatSettings.shake) combatFX.shake(((2 + 0.7 * damage + (isFire ? 1.5 : 0)) / 0.6) * (projectile ? 0.85 : 1) * (scene.shakeScale ?? 1), angle)
  if (animation.damage !== undefined && animation.damage !== null) {
    // With the target's name: the board's own count of this wound or cure (useBoardFX) is
    // then skipped however late the state comes, so a lag never shows it twice
    for (const { x, y, key } of ends) combatFX.floatNumber(x, y, Math.abs(animation.damage), isHeal ? 'heal' : 'damage', { key })
  }
}
