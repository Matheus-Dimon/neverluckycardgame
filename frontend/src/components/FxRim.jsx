import React from 'react'

/**
 * The light that runs round a paid frame and the glow that breathes around it (styles/cosmetic-fx.css).
 * Elements of their own so that only transform and opacity move: the light is a cone turned by a
 * rotation inside a ring-shaped mask, the glow is a shadow already drawn whose opacity changes.
 * Animating the cone's angle and the shadow itself, as before, repainted every card every frame.
 */
export default function FxRim() {
  return (
    <>
      <i className="fx-rim" aria-hidden="true"><i /></i>
      <i className="fx-glow" aria-hidden="true" />
    </>
  )
}
