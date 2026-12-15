import React from 'react'
import Icon from './icons'
import '../styles/cosmetics.css'

/* The small pieces of the cosmetics, drawn by styles/cosmetics.css over the stone of the game. */

const BACK_ICON = {
  back_brasa: 'flame', back_musgo: 'moon', back_real: 'crown', back_fundador: 'star',
  back_lanterna: 'candle', back_cinzas: 'tomb', back_coroa_cinzas: 'crown', back_astral: 'moon',
}
const BADGE_ICON = { badge_fundador: 'star', badge_apoiador: 'candle', badge_cinzas: 'flag', badge_passe_cinzas: 'medal' }

/** The back of a card. id: the item, or nothing for the one everyone has. */
export function CardBack({ id, className = '' }) {
  return (
    <span className={`card-back ${className}`} data-back={id || 'base'} aria-hidden="true">
      <Icon name={BACK_ICON[id] || 'swords'} />
    </span>
  )
}

/** The seal beside the name of a hero. */
export function HeroBadge({ id, label }) {
  if (!id) return null
  return (
    <span className="hero-badge" data-badge={id} title={label} aria-label={label}>
      <Icon name={BADGE_ICON[id] || 'star'} />
    </span>
  )
}
