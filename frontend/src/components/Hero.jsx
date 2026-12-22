import React from 'react'
import Icon from './icons'
import { CardBack, HeroBadge, HeroTitle } from './CosmeticBits'
import { SkinAura, SkinSparks } from './CosmeticFX'
import '../styles/hero-frames.css'

const GEMS = ['tl', 'tr', 'bl', 'br']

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
  rarity, // of the skin worn, from the catalog: the frame of the portrait follows it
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
      {/* The frame: border and gems of the skin's rarity, a gleam that crosses it, the portrait
          floating at rest; a new skin comes in turning (the key restarts it). The skin's own light
          sits behind the portrait and its particles in front (CosmeticFX); the light of the rim
          right behind it, with it in one box (portrait-lit, cosmetic-fx.css) */}
      <div className="hero-frame" data-rarity={rarity ? rarity.toLowerCase() : 'base'}>
        <SkinAura skin={look.skin} />
        <div className="hero-frame-float" key={look.skin || 'base'}>
          <span className="portrait-lit">
            <span className="portrait-rim" aria-hidden="true" />
            {portrait || <img src={image} alt={name} className="hero-img" />}
          </span>
          <span className="hero-frame-sheen" aria-hidden="true" />
          {GEMS.map(corner => <i key={corner} className={`hero-gem hero-gem--${corner}`} aria-hidden="true" />)}
        </div>
        <SkinSparks skin={look.skin} />
      </div>

      <div className="hero-info">
        <div className="hero-name">
          <HeroBadge id={look.badge} label={badgeText} />
          {name}
        </div>
        <HeroTitle id={look.title}>{titleText}</HeroTitle>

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
              <CardBack className="card-back--tiny card-back--fan" /> <strong>{handCount}</strong>
            </div>
          )}
          {deckCount != null && (
            <div className="stat-pile stat-deck" title={labels.deck}>
              <CardBack className="card-back--tiny" /> <strong>{deckCount}</strong>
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
