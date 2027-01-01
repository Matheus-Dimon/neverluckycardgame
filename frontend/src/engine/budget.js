/*
 * What the scene spends at each level, all of it in one place: a level is chosen by the device and the
 * frames it really makes (choreography/device.js, utils/quality.js), and everything goes up or down
 * together. No level loses a miniature, a number or a state: only finish.
 *
 * ratio: the most pixels drawn per CSS px, and least: the fewest (more than an old monitor has: seen
 * this small, the figures' own pixels are drawn twice as fine and averaged, or they sparkle); shapes: the
 * shadow of each figure (or only the dark under its base); torches: how many light the scene; fog: how
 * many sheets of it; motes: how much of what floats in the air, and whether the breath of the heroes is seen;
 * still: nothing moves at rest but the heroes, who breathe at every level: breath, how deeply, and rest, how
 * many frames a second are drawn while they do nothing else. These follow the level at once. texels (of the
 * floor and the wall, per unit of the world), life (those of what moves over them on the boards on sale: boardLife.js) and fine (the heroes' closer cut) cost when they are made and
 * not at each frame: they wait for the next time that is needed.
 *
 * In a fight (engine/fx): marks and sparks, the most particles on the floor and in each of the two layers of
 * the air; chunks, solid chips; ribbon, the vertices for the blades and wakes of a frame, and crowd, how many
 * of these make the ones that can be spared not begin; blasts, lights at once.
 */
export const LEVELS = ['high', 'medium', 'low']
const BUDGET = {
  high: { ratio: 2, least: 2, shapes: true, texels: 64, life: 30, torches: 4, fog: 3, motes: 1, fine: true, still: false, breath: 1, rest: 30, marks: 96, sparks: 1500, ribbon: 4800, crowd: 18, chunks: 640, blasts: 3 },
  medium: { ratio: 2, least: 1, shapes: true, texels: 48, life: 24, torches: 4, fog: 1, motes: 0.5, fine: true, still: false, breath: 1, rest: 30, marks: 64, sparks: 1000, ribbon: 3600, crowd: 12, chunks: 400, blasts: 2 },
  low: { ratio: 1.5, least: 1, shapes: false, texels: 32, life: 20, torches: 2, fog: 0, motes: 0, fine: false, still: true, breath: 0.55, rest: 12, marks: 40, sparks: 600, ribbon: 3000, crowd: 10, chunks: 220, blasts: 0 },
}
/** level: a name, or the game's number for it (0 full, 1 lighter, 2 still). */
export const budgetOf = (level) => BUDGET[level] || BUDGET[LEVELS[level]] || BUDGET.high
/** The canvas's real pixels per CSS px. */
export const pixelRatio = (level, device = 1) => { const { ratio, least } = budgetOf(level); return Math.max(least, Math.min(ratio, device)) }
