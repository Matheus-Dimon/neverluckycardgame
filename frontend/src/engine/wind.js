/*
 * The wind of the hall: only one, for everything it touches (the cloth of the figures and, in the air,
 * whatever floats and burns). It always blows the same way, breathes a little, and now and then a gust
 * crosses the field, first where it comes from and then further on. It is worked out from the hour and the
 * place alone, with nothing drawn by lot, and the same text of numbers serves the scene and the graphics card.
 */
const { sin, cos, max, min } = Math

/** Which way it goes over the floor: { x, z }, of length 1. To the right, and a little toward the player. */
export const WAY = { x: 0.95, z: 0.312 }
/** How strong it is where nothing moves (reduced motion, the lightest level, whoever is frozen): the cloth hangs, and is not a board. */
export const CALM = 0.3
const LAG = 0.55 // seconds a gust takes to cross one unit of the field
const GUST = { low: 0.52, high: 0.94, much: 0.72 }

/** How strong it is at that time (seconds) and place: about 0.3, and over 1 at the height of a gust. */
export function windAt(t, x = 0, z = 0) {
  const k = t - (x * WAY.x + z * WAY.z) * LAG
  const g = max(0, min(1, (sin(k * 0.43) * sin(k * 0.171 + 0.8) - GUST.low) / (GUST.high - GUST.low)))
  return CALM + 0.09 * sin(k * 0.71) + 0.05 * sin(k * 1.93 + 1.3) + GUST.much * g * g * (3 - 2 * g)
}

/** The same, for the graphics card: float nlWind(float t, vec2 at), at: x and z in the world. */
export const WIND = `
const vec2 NL_WAY = vec2(${WAY.x}, ${WAY.z});
float nlWind(float t, vec2 at) {
  float k = t - dot(at, NL_WAY) * ${LAG};
  float g = clamp((sin(k * 0.43) * sin(k * 0.171 + 0.8) - ${GUST.low}) / ${(GUST.high - GUST.low).toFixed(4)}, 0.0, 1.0);
  return ${CALM} + 0.09 * sin(k * 0.71) + 0.05 * sin(k * 1.93 + 1.3) + ${GUST.much} * g * g * (3.0 - 2.0 * g);
}`

/*
 * How far the wind has carried, by that hour, what it takes along (units of the world). It never goes back: a gust
 * pushes it on, and what comes after the gust is only slower.
 */
const DRIFT = { always: 0.42, gust: 0.4 }
export const carriedAt = (t) => t * DRIFT.always + windAt(t) * DRIFT.gust
/** The same, for the graphics card (after WIND): float nlCarried(float t). */
export const CARRIED = `
float nlCarried(float t) { return t * ${DRIFT.always} + nlWind(t, vec2(0.0)) * ${DRIFT.gust}; }`

/** Written into `into` (uWind, holograms/model/material.js), as felt by a figure turned `yaw`: which way it goes in the figure's own x and z, how strong, and the hour its waves are at. */
export function feel(into, yaw, strength, hour) {
  const c = cos(yaw), s = sin(yaw)
  return into.set(WAY.x * c - WAY.z * s, WAY.x * s + WAY.z * c, strength, hour)
}
