import { E, cue, table } from './util.js'

/*
 * The moves as they were before the scores (December 2026), number for number: a unit striking in
 * person, shooting or healing, a hero's power and a spell on its way. The archetypes (attacks.js,
 * spells.js) are drawn over these. 'legacy.launch' and 'legacy.impact' are what AnimationLayer drew.
 */

/** The card strikes in person: draws back, drives into the target, holds a moment and goes home. */
const LUNGE = {
  back: { dur: 130, ease: 'power2.out', pull: 0.16, scale: 1.1, lean: 7, bright: 1.2 },
  drive: { dur: 170, ease: 'power3.in', scale: 1.04, reach: 0.72 },
  contact: { dur: 30, scaleX: 1.12, scaleY: 0.92 },
  hold: { base: 70, perDamage: 8, most: 140 }, // the hit-stop, longer for a harder blow
  home: { dur: 240, ease: 'back.out(1.2)' },
  away: 200, // the card counts as away until this long after the hold (useBoardFX waits for it)
}

/** A unit readies its shot: draws back brightening and lets go at releaseMs. */
// A cleric says its line as it heals; a hero, the line of its power as it uses it

const windUp = (releaseMs, kick = true) => E(0, 'windUp', { releaseMs, pull: 0.13, scale: 1.08, bright: 1.3, kick, home: 240 }, releaseMs + 240)

export const MOVES = table(
  cue('attack.melee', 300, 760, {
    card: [E(0, 'lunge', LUNGE, 720)],
    vfx: [E(0, 'legacy.launch'), E(300, 'legacy.impact')],
  }),
  // The hologram walks to the target, raises the weapon and strikes: the card stays where it is
  cue('attack.melee-holo', 720, 900, { vfx: [E(0, 'legacy.launch'), E(720, 'legacy.impact')] }),
  // An arrow is held long and flies fast; a stone and a spark leave sooner
  cue('attack.shot-arrow', 800, 1100, { card: [windUp(520)], vfx: [E(0, 'legacy.launch'), E(800, 'legacy.impact')] }, { releaseMs: 520 }),
  cue('attack.shot-stone', 800, 1100, { card: [windUp(300)], vfx: [E(0, 'legacy.launch'), E(800, 'legacy.impact')] }, { releaseMs: 300 }),
  cue('attack.shot-spark', 800, 1100, { card: [windUp(340)], vfx: [E(0, 'legacy.launch'), E(800, 'legacy.impact')] }, { releaseMs: 340 }),
  cue('attack.shot-holo', 800, 1100, { vfx: [E(0, 'legacy.launch'), E(800, 'legacy.impact')] }),
  cue('heal.unit', 1000, 1300, { card: [windUp(340, false)], vfx: [E(0, 'legacy.launch'), E(1000, 'legacy.impact')] }, { releaseMs: 340 }),
  cue('heal.holo', 1000, 1300, { vfx: [E(0, 'legacy.launch'), E(1000, 'legacy.impact')] }),
  // A cure is not thrown: it comes down as light on whom it is for; the dead's comes up from under them
  ...['cure', 'gravecure'].flatMap(of => [false, true].map(holo => cue(`heal.${of}${holo ? '-holo' : ''}`, 1000, 1300, {
    ...(holo ? null : { card: [windUp(340, false)] }),
    vfx: [E(0, 'legacy.launch', { ownFlight: true }), E(480, 'wonder.comes', { of }, 520), E(1000, 'legacy.impact'), E(1000, 'wonder.lands', { of })],
  }, holo ? undefined : { releaseMs: 340 }))),
  // The hero leans into what flies and lets it go at the end of the lean (castMs)
  cue('power.cast', 800, 1100, {
    card: [E(0, 'castPose', { castMs: 280, home: 250 }, 530)],
    vfx: [E(0, 'legacy.launch'), E(800, 'legacy.impact')],
  }, { releaseMs: 280 }),
  // Godofredo goes in person, head first
  cue('power.headbutt', 400, 700, { card: [E(0, 'headbutt', null, 400)], vfx: [E(0, 'legacy.launch'), E(400, 'legacy.impact')] }),
  // Robinaldo draws the bow first
  cue('power.bow', 800, 1100, { card: [E(0, 'drawBow', { drawMs: 260 }, 260)], vfx: [E(0, 'legacy.launch'), E(800, 'legacy.impact')] }, { releaseMs: 260 }),
  // With a hologram on the altar, the hologram casts (its gesture sets when the spell leaves)
  cue('power.holo', 800, 1100, { vfx: [E(0, 'legacy.launch'), E(800, 'legacy.impact')] }),
  cue('power.holo-strike', 400, 700, { vfx: [E(0, 'legacy.launch'), E(400, 'legacy.impact')] }),
)
