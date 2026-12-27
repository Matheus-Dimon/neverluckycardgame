import { holograms } from '../holograms/index.js'
import { blowOf, cardOf, schoolOf } from '../vfx/traits.js'

/*
 * What a score needs to know about a move: where it starts and lands, who strikes whom, how hard,
 * which way and of which element. Built once from the payload of INITIATE_ANIMATION; the ops read
 * it and the legacy ones leave in it what the impact needs (the hand a shot leaves from...).
 */
export function sceneOf(animation) {
  const s = animation.startRect, e = animation.endRect
  const sx = s.left + s.width / 2, sy = s.top + s.height / 2
  const ex = e.left + e.width / 2, ey = e.top + e.height / 2
  // What each end is, as the board names it ('card:<id>', 'hero:<key>'), when known; at: the middle
  // of what is hit: the figure that stands on the card, when there is one
  const ends = [e, animation.secondRect].filter(Boolean).map((r, i) => {
    const x = r.left + r.width / 2, y = r.top + r.height / 2, key = animation.targets?.[i] || null
    return { x, y, h: r.height, w: r.width, key, at: holograms.bodyOf(key) || { x, y } }
  })
  const projectile = animation.projectile && animation.projectile !== 'default' ? animation.projectile : null
  const isHeal = (animation.damage || 0) < 0 || projectile === 'healglow'
  const attacker = cardOf(animation.holo?.attackerId || animation.attackerId)
  const unitEl = (id) => (id ? document.querySelector(`.lane-cards [data-card-id="${CSS.escape(id)}"]`) : null)
  return {
    animation,
    from: { x: sx, y: sy, h: s.height, w: s.width },
    to: { x: ex, y: ey, h: e.height, w: e.width },
    start: s, end: e,
    ends,
    duration: animation.duration || 800,
    angle: Math.atan2(ey - sy, ex - sx), // the way the blow goes
    projectile,
    isHeal,
    isFire: projectile === 'fireball' || animation.heroPowerEffect === 'damage',
    curses: animation.heroPowerEffect === 'spell_curse', // ('destroy' is the whole of the shadow)
    blesses: ['empower', 'spell_bless'].includes(animation.heroPowerEffect),
    school: schoolOf(animation), // the element of what flies and lands
    blow: blowOf(animation), // the kind of weapon, when it is a physical hit
    damage: Math.abs(animation.damage || 0),
    attacker, // the catalog card that strikes, when a unit does
    attackerEl: unitEl(animation.attackerId),
    actorEl: unitEl(animation.actorId), // a unit that acts without striking (a cleric healing)
    actor: cardOf(animation.actorId),
    caster: animation.caster || null,
    title: animation.title || null,
  }
}
