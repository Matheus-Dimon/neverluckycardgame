import React, { useEffect, useRef } from 'react'
import { combatFX } from './CombatFX.jsx'
import { spellFX } from './SpellFX.js'
import { strikeSounds } from '../hooks/useMatchSounds.js'
import { tremble } from '../utils/heroMotion.js'
import { holograms } from '../holograms/index.js'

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
    const ends = [e, second].filter(Boolean).map((r, i) => ({ x: r.left + r.width / 2, y: r.top + r.height / 2, key: animation.targets?.[i] || null }))
    const duration = animation.duration || 800
    const projectile = animation.projectile && animation.projectile !== 'default' ? animation.projectile : null
    const isHeal = (animation.damage || 0) < 0 || projectile === 'healglow'
    const isFire = projectile === 'fireball' || animation.heroPowerEffect === 'damage'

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
    const launch = Math.min(animation.launchDelay || 0, duration - 150)
    const fly = () => { for (const end of ends) combatFX.projectile({ x: sx, y: sy }, end, proj, duration - launch, caster) }
    const launched = proj && launch > 0 ? setTimeout(fly, launch) : null
    if (proj && !launched) fly()

    const impactKind = isHeal ? 'heal' : isFire ? 'fire' : projectile === 'spark' ? 'magic' : 'strike'

    const hit = setTimeout(() => {
      strikeSounds.impact(animation)
      // Melee has no projectile → crescent slash on contact.
      if (!projectile && !shown) {
        const angle = Math.atan2(ey - sy, ex - sx)
        combatFX.slash(ex, ey, angle)
      }
      for (const { x, y, key } of ends) {
        if (['destroy', 'spell_curse'].includes(animation.heroPowerEffect)) combatFX.play('curse', x, y, { scale: 1 })
        else combatFX.impact(x, y, impactKind)
        if (caster) spellFX.impact(caster, x, y, {
          heal: isHeal, thin: projectile === 'arrow',
          scale: ends.length > 1 ? (projectile === 'arrow' ? 0.5 : 0.8) : projectile === 'arrow' ? 0.75 : 1, // two arrows share the light of one blow
        })
        if (key?.startsWith('hero:') && !shown) holograms.hurt(key.slice(5), isHeal)
        if (!isHeal) tremble(key, isFire || !projectile ? 6 : 4)
      }
      if (!isHeal) combatFX.shake(isFire ? 11 : projectile ? 5 : 9)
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
