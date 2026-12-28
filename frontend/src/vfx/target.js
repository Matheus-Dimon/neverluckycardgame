import { quality } from '../utils/quality.js'

/*
 * Where the effects are drawn. The recipes (kit.js, effects.js, components/SpellFX.js, the scores' ops)
 * say what a blow, a spell or a cure looks like, in the page's pixels; whoever holds these two seats
 * draws it: the Pixi canvas over the page (engine.js, components/CombatFX.jsx) or, while it shows the
 * fight, the engine of the battlefield (engine/fx), which lifts it into its own space.
 */

/** How much of everything this device draws: fewer and smaller on phones and slow devices. */
export const load = () => [1, 0.7, 0.45][quality.level] * (Math.min(window.innerWidth, window.innerHeight) < 600 ? 0.7 : 1)

/** A seat held by one at a time: the last to take it has it, until it gives it back. */
const seat = () => {
  const held = []
  return {
    get current() { return held[held.length - 1] || null },
    /** Returns how to give it back. */
    take(who) {
      held.push(who)
      return () => {
        const i = held.lastIndexOf(who)
        if (i >= 0) held.splice(i, 1)
      }
    },
  }
}

/** Particles, ribbons and lights: { ready, crowded, emit, ribbon, light, lamp } (as in engine.js), and about for who draws in depth. */
export const particles = seat()
/** Pixel art, numbers, the flash of the scene and the push of the board (see combat.js). */
export const painters = seat()

/** The particles of whoever draws now; with nobody, nothing is drawn. */
export const vfx = {
  get ready() { return !!particles.current?.ready },
  get crowded() { return !!particles.current?.crowded },
  emit(layer, piece) { particles.current?.emit(layer, piece) },
  /** flat: it runs along the floor. */
  ribbon(draw, delay, spare, flat) { particles.current?.ribbon(draw, delay, spare, flat) },
  light(x, y, radius, color, options) { particles.current?.light(x, y, radius, color, options) },
  lamp(x, y, radius, color, strength) { return particles.current?.lamp(x, y, radius, color, strength) ?? null },
  /** Runs `draw`: what it asks for is about what stands at (x, y), wherever round it each piece is born. */
  about(x, y, draw) { return particles.current?.about ? particles.current.about(x, y, draw) : draw() },
}
