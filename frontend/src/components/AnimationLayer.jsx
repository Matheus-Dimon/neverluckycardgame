import React, { useEffect, useRef } from 'react'
import { combatFX } from './CombatFX.jsx'
import { strikeSounds } from '../hooks/useMatchSounds.js'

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
    const ends = [e, second].filter(Boolean).map(r => ({ x: r.left + r.width / 2, y: r.top + r.height / 2 }))
    const duration = animation.duration || 800
    const proj = animation.projectile && animation.projectile !== 'default' ? animation.projectile : null
    const isHeal = (animation.damage || 0) < 0 || proj === 'healglow'
    const isFire = proj === 'fireball' || animation.heroPowerEffect === 'damage'

    strikeSounds.launch(animation)

    // Launch the traveling projectile right away (ranged / spells).
    if (proj) for (const end of ends) combatFX.projectile({ x: sx, y: sy }, end, proj, duration)

    const impactKind = isHeal ? 'heal' : isFire ? 'fire' : proj === 'spark' ? 'magic' : 'strike'

    const hit = setTimeout(() => {
      strikeSounds.impact(animation)
      // Melee has no projectile → crescent slash on contact.
      if (!proj) {
        const angle = Math.atan2(ey - sy, ex - sx)
        combatFX.slash(ex, ey, angle)
      }
      for (const { x, y } of ends) {
        if (animation.heroPowerEffect === 'destroy') combatFX.play('curse', x, y, { scale: 1 })
        else combatFX.impact(x, y, impactKind)
      }
      if (!isHeal) combatFX.shake(isFire ? 11 : proj ? 5 : 9)
      if (animation.damage !== undefined && animation.damage !== null) {
        for (const { x, y } of ends) combatFX.floatNumber(x, y, Math.abs(animation.damage), isHeal ? 'heal' : 'damage')
      }
      onCompleteRef.current?.(animation.callbackAction, animation)
    }, duration)

    return () => clearTimeout(hit)
  }, [animation])

  return null
}
