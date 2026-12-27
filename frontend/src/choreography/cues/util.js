/** One entry of a track: at (ms from the start), the op that plays it, its parameters, how long and how. */
export const E = (at, op, params, dur, ease) => ({ at, op, ...(dur !== undefined ? { dur } : {}), ...(ease ? { ease } : {}), ...(params ? { params } : {}) })

/** A score; the tracks it does not use are left out. */
export const cue = (id, impactMs, totalMs, tracks, params) => ({ id, impactMs, totalMs, tracks, ...(params ? { params } : {}) })

/** A table of scores by id. */
export const table = (...cues) => Object.fromEntries(cues.map(c => [c.id, c]))
