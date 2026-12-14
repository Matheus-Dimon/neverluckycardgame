import React from 'react'
import Icon from './icons'

export default function Hero({
  name = 'Hero',
  hp = 30,
  mana = 0,
  armor = 0,
  image,
  portrait, // drawn in place of the image
  onClick,
  isTargetable = false,
  isPicked = false, // the first of the two targets of a power
  heroKey = 'player'
}) {

  return (
    <div
      data-hero={heroKey}
      className={`hero ${isTargetable ? 'targetable' : ''} ${isPicked ? 'picked' : ''}`}
      onClick={onClick}
    >
      {portrait || <img src={image} alt={name} className="hero-img" />}

      <div className="hero-info">
        <div className="hero-name">{name}</div>

        <div className="hero-stats">
          <div className="stat-hp">
            <Icon name="heart" /> <strong>{hp}</strong>
          </div>
          {armor > 0 && (
            <div className="stat-armor">
              <Icon name="shield" /> <strong>{armor}</strong>
            </div>
          )}
        </div>

        <div className="hero-resources" aria-hidden>
          <div className="hero-mana">{mana}</div>
        </div>
      </div>
    </div>
  )
}
