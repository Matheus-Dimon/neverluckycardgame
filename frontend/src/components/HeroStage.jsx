import React from 'react'
import { createPortal } from 'react-dom'
import { hologramSettings, holograms } from '../holograms/index.js'
import { DANCES } from '../holograms/dances.js'
import { presenter } from '../choreography/presenter.js'
import { emotes } from '../utils/emotes.js'
import { sfx } from '../utils/sfx.js'
import EmoteEmblem from './EmoteEmblem.jsx'
import '../styles/emotes.css'
import '../styles/hero-stage.css'

/*
 * The altar of each side: the part of the field that belongs to the hero. Their 3D hologram stands on
 * it (holograms/stage.js finds .hero-holo) and casts the spells and the powers from there. Without
 * holograms the same figure stands there, flat: the colour half of its picture. A click here is a click on the hero.
 */
export const NOBODY = { player1: 'guerreiro', player2: 'necromante' } // a match with no hero chosen

/** The emote of a side: the drawing over the hero, and the hologram's dance with its sound. */
function Emote({ playerKey, anchor }) {
  const now = React.useSyncExternalStore(emotes.subscribe, () => emotes.get(playerKey))
  const [place, setPlace] = React.useState(null)
  React.useEffect(() => {
    if (!now || !anchor.current) { setPlace(null); return }
    // Over the hero, wherever they are seen standing (the engine of the battlefield has its own altars)
    const seen = presenter.current?.places.hero(playerKey)
    const r = seen ? { left: seen.x - seen.h * 0.36, width: seen.h * 0.72, top: seen.y - seen.h / 2 } : anchor.current.getBoundingClientRect()
    setPlace({ left: r.left + r.width / 2, top: Math.max(36, r.top + 6) })
    sfx.play(now.id.replace('_', '.'), { pan: (r.left + r.width / 2) / window.innerWidth * 2 - 1 })
    holograms.dance(playerKey, now.id)
  }, [now])
  if (!now || !place) return null
  return createPortal(
    <span key={now.at} className="emote-over" style={{ ...place, '--emote-ms': `${DANCES[now.id].ms}ms` }} aria-hidden="true">
      <EmoteEmblem id={now.id} />
      {[1, 2, 3].map(i => <span key={i} className="emote-spark"><EmoteEmblem id={now.id} /></span>)}
    </span>, document.body)
}

export default function HeroStage({ playerKey, portrait, hp, onClick, isTargetable = false }) {
  const [on, setOn] = React.useState(() => hologramSettings.on)
  React.useEffect(() => hologramSettings.subscribe(() => setOn(hologramSettings.on)), [])
  const root = React.useRef(null)
  const emote = React.useSyncExternalStore(emotes.subscribe, () => emotes.get(playerKey))
  const who = portrait || NOBODY[playerKey]
  return (
    <div ref={root} className={`hero-stage ${isTargetable ? 'targetable' : ''}`} data-hero-stage={playerKey} onClick={onClick}>
      <span className="hero-altar" aria-hidden="true" />
      {/* At zero life the figure breaks apart: the stage sees that it is gone */}
      {on ? hp > 0 && <span className="hero-holo" data-holo-hero={playerKey} data-holo-art={who} />
        : <span className={`hero-stage-picture ${emote ? 'is-dancing' : ''}`} style={{ backgroundImage: `url(${import.meta.env.BASE_URL || '/'}holo/hero-${who}.webp)` }} />}
      <Emote playerKey={playerKey} anchor={root} />
    </div>
  )
}
