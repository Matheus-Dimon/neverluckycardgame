import { E, cue, table } from './util.js'

/*
 * The deaths: chosen by what killed the card, then by what it is (choreography/causes.js). The card
 * left the match already; its picture stays on the board for totalMs and dies there (BattlefieldLane
 * keeps it that long). In a death the art may come apart: it is the one place it is allowed to.
 * The card's cry is the CC0 one of its voice (useMatchSounds); its last line comes after it.
 */
const lastWords = (at) => E(at, 'say', { trigger: 'death' })

export const DEATHS = table(
  // 1. The plain one: it cracks with a tremor, stands as stone for a moment, breaks into pieces and sinks
  cue('death.stone', 0, 1100, {
    card: [E(0, 'die.stone', { crackMs: 200, stoneAt: 140, stoneMs: 320, crumbleAt: 550 }, 1100)],
    vfx: [E(550, 'die.crumble', null, 500)],
    voice: [lastWords(250)],
  }, { crumbleAt: 550 }),
  // 3. Ice: rime closes over it, crystals grow round it, a short silence, and it shatters
  cue('death.ice', 0, 1150, {
    card: [E(0, 'die.freeze', { veilMs: 260, holdMs: 240, shatterAt: 620 }, 1150)],
    vfx: [E(60, 'die.crystals', null, 520), E(620, 'die.shatter', { ramp: 'ice', chips: 22 }, 500)],
    sfx: [E(0, 'sfx.play', { name: 'freeze' }), E(620, 'sfx.play', { name: 'hit.ice' })],
    voice: [lastWords(150)],
  }),
  // 4. Lightning: it becomes its own silhouette, flickers, and comes apart in sparks
  cue('death.lightning', 0, 1000, {
    card: [E(0, 'die.silhouette', { flickers: 3, dissolveAt: 480, dissolveMs: 360 }, 1000)],
    vfx: [E(0, 'die.arcs', null, 420), E(480, 'die.sparks', { ramp: 'bolt', n: 28 }, 500)],
    sfx: [E(480, 'sfx.play', { name: 'hit.lightning', volume: 0.7 })],
    voice: [lastWords(100)],
  }),
  // 5. Shadow or poison: the colour drains from the top, it melts and runs down
  cue('death.melt', 0, 1300, {
    card: [E(0, 'die.melt', { veilMs: 380, meltAt: 200, meltMs: 900 }, 1300)],
    vfx: [E(250, 'die.drip', { ramp: 'dark', n: 14 }, 800), E(700, 'die.puddle', { ramp: 'dark' }, 600)],
    sfx: [E(200, 'sfx.play', { name: 'hit.shadow', volume: 0.6 })],
    voice: [lastWords(100)],
  }),
  // 6. Holy: it whitens and dissolves into light that goes up
  cue('death.holy', 0, 1200, {
    card: [E(0, 'die.ascend', { brightMs: 320, riseMs: 700 }, 1200)],
    vfx: [E(120, 'die.light', null, 900)],
    sfx: [E(100, 'sfx.play', { name: 'cast.holy', volume: 0.6 })],
    voice: [lastWords(80)],
  }),
  // Fire: the rim chars, the card goes to ash and the ash goes up in embers
  cue('death.fire', 0, 1200, { card: [E(0, 'die.burn', { veilMs: 300, ashAt: 380, ashMs: 600 }, 1200)], vfx: [E(0, 'die.flames', null, 600), E(450, 'die.ash', { n: 18 }, 700)], sfx: [E(0, 'sfx.play', { name: 'hit.fire', volume: 0.6 })], voice: [lastWords(80)] }),
  // A heavy blow: the card is thrown out along the blow, turning, and the dust settles where it stood
  cue('death.thrown', 0, 900, { card: [E(0, 'die.thrown', { reach: 1.4, turn: 26, flyMs: 520 }, 900)], vfx: [E(0, 'die.dust', null, 600)], sfx: [E(0, 'sfx.play', { name: 'thud', volume: 0.8 })], voice: [lastWords(40)] }),
  // A machine: the picture fails in lines, it jerks, sparks and goes dark
  cue('death.machine', 0, 1150, { card: [E(0, 'die.fail', { veilMs: 200, jerks: 5, offAt: 700 }, 1150)], vfx: [E(150, 'die.sparks', { ramp: 'metal', n: 18 }, 500), E(700, 'die.smoke', null, 450)], sfx: [E(700, 'sfx.play', { name: 'thud', volume: 0.5 })], voice: [lastWords(60)] }),
  // A legendary: it holds, the gold rises in it, and it breaks in light with the whole field watching
  cue('death.legendary', 0, 1700, { card: [E(0, 'die.legend', { holdMs: 380, glowMs: 420, breakAt: 820 }, 1700)], vfx: [E(300, 'die.light', null, 900), E(820, 'die.shatter', { ramp: 'gold', chips: 26 }, 600)], camera: [E(820, 'camera.flash', { alpha: 0.2 }, 300), E(820, 'camera.shake', { intensity: 8, angle: 1.5708 })], voice: [lastWords(60)] }), // (its sound: useMatchSounds)
  // A hero falls: what finale() drew, at the times of its score
  cue('death.hero', 0, 1100, { vfx: [E(0, 'die.hero', { second: 200, rubbleAt: 250 }, 900)], camera: [E(0, 'camera.flash', { alpha: 0.35 }, 600), E(0, 'camera.shake', { intensity: 14, angle: 1.5708 }), E(250, 'camera.shake', { intensity: 11 })] }),
)
