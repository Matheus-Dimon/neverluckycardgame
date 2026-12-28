/*
 * Who shows the fight. The scores say what happens and when (director.js), the recipes what it looks
 * like (vfx/): with nobody here, that is drawn over the page of cards, with the holograms over them.
 * The engine of the battlefield takes the place while it is on the screen (engine/present.js) and
 * gives it back when it leaves, whatever the reason: the fight then goes on over the cards.
 *
 *   figures   who stands on the field: the same answers as holograms/index.js
 *   places    where things are on the page: the same answers as choreography/places.js
 *   ops       { [op of a score]: (entry, scene, run) }: what it does its own way; the others are the
 *             common ones. Never a sound or a line
 *   awayFor   (id) → ms until the unit that went to strike is back in its place
 *   answerIn  (id) → ms until whoever it struck strikes it back; null: nobody is seen doing it
 *   mark      (id) → that unit is shown as the one a blow would fall on; null: nobody
 *   settle    () → what it is showing goes to its end at once
 */
let current = null

export const presenter = {
  get current() { return current },
  /** Shows the fight from now on. Returns how to give the place back (nothing if someone else has taken it). */
  take(next) {
    current = next
    return () => { if (current === next) current = null }
  },
}
