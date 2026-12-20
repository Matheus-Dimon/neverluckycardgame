import React from 'react'
import { hologramSettings } from '../holograms/index.js'
import '../styles/hero-stage.css'

/*
 * The altar of each side: the part of the field that belongs to the hero. Their 3D hologram stands on
 * it (holograms/stage.js finds .hero-holo) and casts the spells and the powers from there. Without
 * holograms the same figure stands there, flat: the colour half of its picture. A click here is a click on the hero.
 */
const NOBODY = { player1: 'guerreiro', player2: 'necromante' } // a match with no hero chosen

export default function HeroStage({ playerKey, portrait, hp, onClick, isTargetable = false }) {
  const [on, setOn] = React.useState(() => hologramSettings.on)
  React.useEffect(() => hologramSettings.subscribe(() => setOn(hologramSettings.on)), [])
  const who = portrait || NOBODY[playerKey]
  return (
    <div className={`hero-stage ${isTargetable ? 'targetable' : ''}`} data-hero-stage={playerKey} onClick={onClick}>
      <span className="hero-altar" aria-hidden="true" />
      {/* At zero life the figure breaks apart: the stage sees that it is gone */}
      {on ? hp > 0 && <span className="hero-holo" data-holo-hero={playerKey} data-holo-art={who} />
        : <span className="hero-stage-picture" style={{ backgroundImage: `url(${import.meta.env.BASE_URL || '/'}holo/hero-${who}.png)` }} />}
    </div>
  )
}
