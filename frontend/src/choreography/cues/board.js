import { cue, table } from './util.js'

/*
 * What follows from a move on the board (useBoardFX) and the pace of the rival: as they were before
 * the scores, number for number. The deaths of deaths.js and the entries of entries.js replace them
 * where a card has its own.
 */
export const BOARD = table(
  // The rival waits for the blow to show, and a little more, before the next move
  cue('pace.ai', 0, 800, {}, { thinking: 800, afterMove: 400, withoutAnimation: 700 }),
  // A card reaches its place from the hand (the flight and the row closing up) and settles
  cue('entry.land', 260, 600, {}, { flight: 280, landing: 260, stagger: 80, settle: 300 }),
  // The unit cracks and turns to stone where it fell, and only then breaks apart (BattlefieldLane)
  cue('death.stone', 0, 1100, {}, { crumbleAt: 550 }),
  // When each area spell reaches whom it hits: its wounds show then
  cue('spell.area-ranged', 280, 900, {}),
  cue('spell.area-melee', 200, 900, {}),
  cue('spell.area-everyone', 300, 900, {}),
  cue('spell.area-all', 150, 900, {}),
  // Zebedelfo's sneeze: the hologram sneezes at sneezeAt and the sparks reach the enemy units after
  cue('power.sneeze', 740, 1200, {}, { sneezeAt: 460, flight: 450 }),
  // A power without a target, cast where the hero stands
  cue('power.untargeted', 420, 900, {}),
  cue('spell.untargeted', 320, 900, {}),
)
