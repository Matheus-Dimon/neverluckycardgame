import React, { useEffect, useRef } from 'react'
import { combatFX } from './CombatFX.jsx'
import { spellFX } from './SpellFX.js'
import { strikeSounds } from '../hooks/useMatchSounds.js'
import { tremble } from '../utils/heroMotion.js'
import { holograms } from '../holograms/index.js'
import { recoil } from '../utils/combatAnimation.js'
import { blowOf, materialOf, schoolOf } from '../vfx/traits.js'

/**
 * AnimationLayer — timing/orchestration only.
 *
 * It keeps the exact onComplete contract (fires the queued callbackAction
 * that applies damage/heal after `duration`), but the *visuals* are now
 * delegated to combatFX, which plays the pixel art films. What the blow causes
 * beyond its target is drawn by useBoardFX, from the new state.
 */
export default function AnimationLayer({ animation, onComplete }) {
  // Through a ref: the board re-rendering midway must not start the animation over
  const onCompleteRef = useRef(onComplete)
  onCompleteRef.current = onComplete

  useEffect(() => {
    if (!animation.active || !animation.startRect || !animation.endRect) return

    const s = animation.startRect
    const e = animation.endRect
    const sx = s.left + s.width / 2
    const sy = s.top + s.height / 2
    const ex = e.left + e.width / 2
    const ey = e.top + e.height / 2
    const second = animation.secondRect // the other target of a power that has two
    // targets: what each end is, as the board names it ('card:<id>', 'hero:<key>'), when known
    const ends = [e, second].filter(Boolean).map((r, i) => ({ x: r.left + r.width / 2, y: r.top + r.height / 2, h: r.height, key: animation.targets?.[i] || null }))
    const duration = animation.duration || 800
    const angle = Math.atan2(ey - sy, ex - sx) // the way the blow goes
    const projectile = animation.projectile && animation.projectile !== 'default' ? animation.projectile : null
    const isHeal = (animation.damage || 0) < 0 || projectile === 'healglow'
    const isFire = projectile === 'fireball' || animation.heroPowerEffect === 'damage'
    const curses = animation.heroPowerEffect === 'spell_curse' // ('destroy' is the whole of the shadow)
    const blesses = ['empower', 'spell_bless'].includes(animation.heroPowerEffect)
    const school = schoolOf(animation) // the element of what flies and lands
    const blow = blowOf(animation) // the kind of weapon, when it is a physical hit

    // The hero's hologram casts it: the gesture first, and the spell leaves the hand in time to land
    // when it would have landed anyway (the move has already gone: nothing waits for this)
    const leaves = animation.heroCast
      ? holograms.cast({ key: animation.caster, ...animation.heroCast, to: ends, duration, heal: isHeal })
      : null
    if (leaves !== null) animation.launchDelay = Math.max(animation.launchDelay || 0, leaves)

    strikeSounds.launch(animation)

    // A power of a hero wearing a look from the shop: its light gathers, flies and bursts
    const caster = animation.heroPowerEffect && spellFX.has(animation.caster) ? animation.caster : null
    if (caster) spellFX.cast(caster, sx, sy)

    // The projectile leaves at once (or once the bow is drawn) and arrives on impact
    // A unit with a hologram: the hologram walks, shoots or casts, and lands its blow on time
    const shown = animation.holo && holograms.act({
      ...animation.holo,
      targetId: animation.holo.targetId || (ends[0].key?.startsWith('hero:') ? ends[0].key : null),
      from: { x: sx, y: sy }, to: { x: ex, y: ey }, duration,
    })
    const proj = shown ? null : projectile
    const launch = Math.max(0, Math.min(animation.launchDelay || 0, duration - 150))
    // It is in the air until the very instant the blow lands
    const fly = () => { for (const end of ends) combatFX.projectile({ x: sx, y: sy }, end, proj, duration, caster, { flight: duration - launch, school, size: end.h }) }
    const launched = proj && launch > 0 ? setTimeout(fly, launch) : null
    if (proj && !launched) fly()
    // Anticipation: the element gathers in the hand, or the lunge (and the jaws) comes before the hit
    if (projectile && !['arrow', 'stone'].includes(projectile) && launch > 100) combatFX.gather(school, sx, sy, s.height, launch / 1000)
    if (!projectile && !shown && !isHeal) combatFX.anticipate(blow, ex, ey, e.height, angle, duration / 1000)

    const impactKind = curses ? 'curse' : blesses ? 'magic' : isHeal ? 'heal' : isFire ? 'fire' : projectile === 'spark' ? 'magic' : 'strike'

    const hit = setTimeout(() => {
      strikeSounds.impact(animation)
      const damage = Math.abs(animation.damage || 0)
      const share = ends.length > 1 ? (projectile === 'arrow' ? 0.5 : 0.8) : projectile === 'arrow' ? 0.75 : 1 // two arrows share the light of one blow
      for (const { x, y, h, key } of ends) {
        combatFX.impact(x, y, impactKind, h, { school, blow, angle, damage, material: materialOf(key), power: ends.length > 1 ? 0.8 : blesses ? 0.75 : animation.heroPowerEffect === 'destroy' ? 1.2 : 1 })
        if (caster) spellFX.impact(caster, x, y, { heal: isHeal, thin: projectile === 'arrow', scale: share })
        if (key?.startsWith('hero:') && !shown) holograms.hurt(key.slice(5), isHeal)
        if (isHeal) continue
        // A card without a hologram is thrown back; a hero and a hologram shake (the figure reacts itself)
        if (key?.startsWith('card:') && !holograms.has(key.slice(5))) recoil(key, angle, damage)
        else tremble(key, isFire || !projectile ? 6 : 4)
      }
      // The board gives way along the blow, more for a harder one
      if (!isHeal) combatFX.shake(((2 + 0.7 * damage + (isFire ? 1.5 : 0)) / 0.6) * (projectile ? 0.7 : 1), angle)
      if (animation.damage !== undefined && animation.damage !== null) {
        // With the target's name: the board's own count of this wound or cure (useBoardFX) is
        // then skipped however late the state comes, so a lag never shows it twice
        for (const { x, y, key } of ends) combatFX.floatNumber(x, y, Math.abs(animation.damage), isHeal ? 'heal' : 'damage', { key })
      }
      onCompleteRef.current?.(animation.callbackAction, animation)
    }, duration)

    return () => { clearTimeout(hit); clearTimeout(launched) }
  }, [animation])

  return null
}
