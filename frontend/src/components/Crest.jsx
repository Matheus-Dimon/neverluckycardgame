import React from 'react'
import arms from '../images/brand/escudo.webp'
import '../styles/crest.css'

/*
 * The arms of NeverLucky: a die of black stone broken by the lava it stands in, on a shield with laurels.
 * Luck, destroyed. It is the owner's own art (scripts/brand): one picture for every size. Over it the lava
 * breathes, which is the picture again, only where it burns, and sparks leave it; `small` (a banner) is the
 * picture alone, and with reduced motion nothing moves.
 */
const SPARKS = 9

export default function Crest({ size = 200, small = size <= 64, className = '', title = 'NeverLucky' }) {
  return (
    <span className={`crest ${small ? 'is-small' : ''} ${className}`} style={{ '--crest': `${size}px` }} role="img" aria-label={title}>
      {!small && <i className="crest-heat" />}
      <img src={arms} width="560" height="628" alt="" draggable="false" />
      {!small && <i className="crest-lava" style={{ backgroundImage: `url(${arms})` }} />}
      {!small && <span className="crest-sparks">{Array.from({ length: SPARKS }, (_, i) => <i key={i} />)}</span>}
    </span>
  )
}
