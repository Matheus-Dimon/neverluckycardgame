import React from 'react'
import Icon from './icons'
import { CardBack, HeroBadge } from './CosmeticBits'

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
  heroKey = 'player',
  look = {}, // what the player wears: skin, title and badge here, back on the piles
  titleText, // the title worn, in the language of the screen
  badgeText,
  deckCount, // cards left in the deck
  handCount, // cards in the hand, shown only for the opponent
  labels = {},
}) {

  return (
    <div
      data-hero={heroKey}
      data-skin={look.skin || undefined}
      className={`hero ${isTargetable ? 'targetable' : ''} ${isPicked ? 'picked' : ''}`}
      onClick={onClick}
    >
      {portrait || <img src={image} alt={name} className="hero-img" />}

      <div className="hero-info">
        <div className="hero-name">
          <HeroBadge id={look.badge} label={badgeText} />
          {name}
        </div>
        {titleText && <div className="hero-title">{titleText}</div>}

        <div className="hero-stats">
          <div className="stat-hp">
            <Icon name="heart" /> <strong>{hp}</strong>
          </div>
          {armor > 0 && (
            <div className="stat-armor">
              <Icon name="shield" /> <strong>{armor}</strong>
            </div>
          )}
          {handCount != null && (
            <div className="stat-pile stat-hand" title={labels.hand}>
              <CardBack id={look.back} className="card-back--tiny card-back--fan" /> <strong>{handCount}</strong>
            </div>
          )}
          {deckCount != null && (
            <div className="stat-pile stat-deck" title={labels.deck}>
              <CardBack id={look.back} className="card-back--tiny" /> <strong>{deckCount}</strong>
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
