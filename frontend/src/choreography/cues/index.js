import { MOVES } from './moves.js'
import { BOARD } from './board.js'
import { ATTACKS, SHOTS } from './attacks.js'
import { SPELLS } from './spells.js'
import { DEATHS } from './deaths.js'

/** Every score, by id. The only place a duration of the fights is written. The later ones refine the first. */
export const CUES = { ...MOVES, ...BOARD, ...ATTACKS, ...SHOTS, ...SPELLS, ...DEATHS }

/** A score by id; the plain melee blow when there is none of that name. */
export const cueOf = (id) => CUES[id] || CUES['attack.melee']

/** A number of a score: its params first, then an entry's. */
export const paramOf = (id, name, fallback = 0) => CUES[id]?.params?.[name] ?? fallback
