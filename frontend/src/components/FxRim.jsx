import React from 'react'

/**
 * The light on the border of a paid frame or a shop item, and the glow around it (styles/cosmetic-fx.css).
 * Elements of their own so that only transform and opacity move: in the shop the light is a cone
 * turned inside a ring-shaped mask; on a card each frame moves it its own way (none turns it). The
 * glow is a shadow already drawn whose opacity changes.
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
