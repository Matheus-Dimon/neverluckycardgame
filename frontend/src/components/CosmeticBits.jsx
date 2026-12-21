import React from 'react'
import Icon from './icons'
import '../styles/cosmetics.css'
import '../styles/cosmetic-fx.css'
import '../styles/titles.css'

/* The small pieces of the cosmetics, drawn by styles/cosmetics.css over the stone of the game. */

const BADGE_ICON = { badge_fundador: 'star', badge_apoiador: 'candle', badge_cinzas: 'flag', badge_passe_cinzas: 'medal' }

/**
 * The stone back everyone has: only the icon of the piles beside the hero. No card back is sold,
 * since the game never shows a card face down.
 */
export function CardBack({ className = '' }) {
  return (
    <span className={`card-back ${className}`} aria-hidden="true">
      <Icon name="swords" />
    </span>
  )
}

/** The title under the name of a hero, on the plaque that is only its own (styles/titles.css). */
export function HeroTitle({ id, children }) {
  if (!children) return null
  return <div className="hero-title" data-title={id || undefined}><span className="title-plate"><b>{children}</b></span></div>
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
