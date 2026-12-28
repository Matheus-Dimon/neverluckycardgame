/*
 * What the scene spends at each level, all of it in one place: a level is chosen by the device and the
 * frames it really makes (choreography/device.js, utils/quality.js), and everything goes up or down
 * together. No level loses a miniature, a number or a state: only finish.
 *
 * ratio: the most pixels drawn per CSS px, and least: the fewest (more than an old monitor has: seen
 * this small, the figures' own pixels are drawn twice as fine and averaged, or they sparkle); shapes: the
 * shadow of each figure (or only the dark under its base); torches: how many light the scene; fog: how
 * many sheets of it; motes: how much of what floats in the air; still: nothing moves at rest. These follow
 * the level at once. texels (of the floor and the wall, per unit of the world) and fine (the heroes' closer
 * cut) cost when they are made and not at each frame: they wait for the next time that is needed.
 */
export const LEVELS = ['high', 'medium', 'low']
const BUDGET = {
  high: { ratio: 2, least: 2, shapes: true, texels: 64, torches: 4, fog: 3, motes: 1, fine: true, still: false },
  medium: { ratio: 2, least: 1, shapes: true, texels: 48, torches: 4, fog: 1, motes: 0.5, fine: true, still: false },
  low: { ratio: 1.5, least: 1, shapes: false, texels: 32, torches: 2, fog: 0, motes: 0, fine: false, still: true },
}
/** level: a name, or the game's number for it (0 full, 1 lighter, 2 still). */
export const budgetOf = (level) => BUDGET[level] || BUDGET[LEVELS[level]] || BUDGET.high
/** The canvas's real pixels per CSS px. */
export const pixelRatio = (level, device = 1) => { const { ratio, least } = budgetOf(level); return Math.max(least, Math.min(ratio, device)) }
