import { E, cue, table } from './util.js'

/*
 * The attacks, by archetype: each one has an anticipation, a drive, an impact with a hit-stop of
 * 40 to 90 ms, the target's reaction and a recovery. The intensity grows with the damage: the ops
 * read the tier (1 to 3 light, 4 to 6 medium, 7 or more heavy) and scale what they draw.
 * Each archetype has a card version (the card itself moves) and a hologram version (the figure walks
 * and strikes; it lands its blow at 720 ms, as it always did). Over both, what the legacy drew.
 */

/** The lunge of moves.js, with the hit-stop of the brief: 40 ms, and 6 more a point, 90 at most. */
export const LUNGE = {
  back: { dur: 130, ease: 'power2.out', pull: 0.16, scale: 1.1, lean: 7, bright: 1.2 },
  drive: { dur: 170, ease: 'power3.in', scale: 1.04, reach: 0.72 },
  contact: { dur: 30, scaleX: 1.12, scaleY: 0.92 },
  hold: { base: 40, perDamage: 6, most: 90 },
  home: { dur: 240, ease: 'back.out(1.2)' },
  away: 200,
}

/** The card goes up, hangs, and comes down on the target with its whole weight. */
const RISE = {
  up: { dur: 210, ease: 'power2.out', lift: 0.42, scale: 1.08 }, // above the target, half its height
  drop: { dur: 150, ease: 'power4.in' },
  contact: { dur: 60, scaleX: 1.12, scaleY: 0.9 },
  hold: { base: 50, perDamage: 6, most: 90 },
  home: { dur: 280, ease: 'back.out(1.4)' },
  away: 220,
}

/** The blow that kills: a longer hit-stop, a flash and a heavier push, a burst through the target. */
const LETHAL_HOLD = { base: 90, perDamage: 4, most: 140 }
const lethal = (I) => [
  E(I, 'camera.flash', { alpha: 0.16 }, 200),
  E(I, 'camera.shake', { intensity: 9 }),
  E(I, 'lethal.burst', { size: [1, 1.15, 1.3] }, 520),
]

const melee = (archetype, card, layers, total = 980) => [
  cue(`attack.${archetype}`, card.impact, total, {
    card: [card.entry],
    vfx: [E(0, 'legacy.launch', card.ownAnticipation ? { ownAnticipation: true } : undefined), E(card.impact, 'legacy.impact'), ...layers(card.impact)],
    voice: [E(0, 'say', { trigger: 'attack', gate: true })],
  }),
  cue(`attack.${archetype}-lethal`, card.impact, total + 120, {
    card: [{ ...card.entry, params: { ...card.entry.params, hold: LETHAL_HOLD }, dur: card.entry.dur + 50 }],
    vfx: [E(0, 'legacy.launch', card.ownAnticipation ? { ownAnticipation: true } : undefined), E(card.impact, 'legacy.impact'), ...layers(card.impact), ...lethal(card.impact)],
    voice: [E(0, 'say', { trigger: 'attack', gate: true })],
  }),
  cue(`attack.${archetype}-holo`, 720, total + 360, {
    vfx: [E(0, 'legacy.launch'), E(720, 'legacy.impact'), ...layers(720)],
    voice: [E(0, 'say', { trigger: 'attack', gate: true })],
  }),
]

export const ATTACKS = table(
  // 1. Slash: a bright arc through the target and the cut that closes on it
  ...melee('slash', { impact: 300, entry: E(0, 'lunge', LUNGE, 660) }, (I) => [
    E(I - 40, 'slash.arc', { radius: [54, 62, 74], width: [14, 17, 22], sweepMs: 80, lifeMs: 300 }, 300),
    E(I + 40, 'slash.seal', { length: [0.55, 0.7, 0.85], drawMs: 60, lifeMs: 260 }, 260),
  ]),
  // 2. Crush: the card rises, its shadow grows under it, it falls and the floor cracks
  ...melee('crush', { impact: 360, ownAnticipation: true, entry: E(0, 'rise', RISE, 760) }, (I) => [
    E(Math.max(0, I - 260), 'crush.shadow', { size: [70, 90, 120] }, 260),
    E(I, 'crush.crack', { size: [80, 105, 140], chips: [6, 10, 16], dust: [5, 8, 12] }, 600),
    E(I, 'sfx.play', { name: 'thud', volume: [0.6, 0.8, 1] }),
  ], 1060),
  // 3. Thrust: a straight line, very fast; it goes through and throws sparks along its axis
  ...melee('thrust', { impact: 300, entry: E(0, 'lunge', { ...LUNGE, back: { ...LUNGE.back, dur: 150, lean: 2 }, drive: { ...LUNGE.drive, dur: 150, ease: 'expo.in' } }, 660) }, (I) => [
    E(I - 60, 'thrust.line', { width: [6, 8, 11], drawMs: 50, lifeMs: 200 }, 200),
    E(I, 'thrust.pierce', { sparks: [10, 16, 24], through: [0.4, 0.55, 0.75] }, 400),
  ]),
  // 4. Claw: three rakes side by side, torn across the target
  ...melee('claw', { impact: 300, entry: E(0, 'lunge', { ...LUNGE, back: { ...LUNGE.back, lean: 11 } }, 660) }, (I) => [
    E(I - 30, 'claw.rake', { rakes: 3, length: [0.5, 0.62, 0.78], width: [5, 6, 8], drawMs: 70, lifeMs: 300 }, 300),
    E(I, 'claw.tear', { bits: [5, 8, 12] }, 420),
  ]),
  // 5. Arcane: the blow is charged in the hand, and a sign of runes opens where it lands
  ...melee('arcane', { impact: 320, entry: E(0, 'lunge', { ...LUNGE, back: { ...LUNGE.back, dur: 150, bright: 1.35 } }, 680) }, (I) => [
    E(0, 'arcane.charge', null, 150),
    E(I, 'arcane.sigil', { size: [0.8, 1, 1.2] }, 420),
  ]),
  // 6. Shadow: the attacker darkens and the dark bites inward at the contact
  ...melee('shadow', { impact: 340, entry: E(0, 'lunge', { ...LUNGE, back: { ...LUNGE.back, dur: 170, bright: 0.7 } }, 700) }, (I) => [
    E(0, 'shadow.veil', null, 340),
    E(I, 'shadow.bite', { size: [0.8, 1, 1.25] }, 420),
  ]),
)

/*
 * Shots: the charge in the hand, the release with the shooter's recoil and the trail, the impact.
 * The release is when the card (windUp) or the figure lets go; it flies until the impact.
 */
const windUp = (releaseMs, kick = true) => E(0, 'windUp', { releaseMs, pull: 0.13, scale: 1.08, bright: 1.3, kick, home: 240 }, releaseMs + 240)
const shot = (id, releaseMs, layers, holo = false) => cue(id, 800, 1150, {
  ...(holo ? {} : { card: [windUp(releaseMs)] }),
  vfx: [E(0, 'legacy.launch'), E(Math.max(0, releaseMs - 260), 'shot.charge', { dur: Math.min(260, releaseMs) }, Math.min(260, releaseMs)), E(releaseMs, 'shot.recoil', null, 120), E(800, 'legacy.impact'), ...layers],
  voice: [E(0, 'say', { trigger: 'attack', gate: true })],
}, { releaseMs })

export const SHOTS = table(
  shot('attack.shot-arrow', 520, [E(800, 'impact.ring', { ramp: 'metal', size: [0.6, 0.8, 1] }, 340)]),
  shot('attack.shot-stone', 300, [E(800, 'impact.ring', { ramp: 'dust', size: [0.7, 0.9, 1.1] }, 340)]),
  shot('attack.shot-spark', 340, [E(800, 'impact.ring', { ramp: 'school', size: [0.7, 0.9, 1.1] }, 340)]),
  shot('attack.shot-holo', 0, [E(800, 'impact.ring', { ramp: 'school', size: [0.6, 0.8, 1] }, 340)], true),
  // The sling: a stone whirled before it goes, a puff of dust where it lands
  shot('attack.shot-sling', 300, [E(800, 'impact.ring', { ramp: 'dust', size: [0.8, 1, 1.2] }, 340), E(800, 'crush.crack', { size: [40, 55, 70], chips: [3, 5, 7], dust: [3, 5, 7] }, 350)]),
  // From the mist: the arrow leaves a grey veil behind and lands without a sound before the hit
  shot('attack.shot-mist', 520, [E(380, 'shot.mist', null, 500), E(800, 'impact.ring', { ramp: 'steel', size: [0.6, 0.8, 1] }, 340)]),
  // The dart: green where it lands, dripping
  shot('attack.shot-venom', 520, [E(800, 'shot.venom', { drops: [6, 9, 12] }, 350)]),
)
