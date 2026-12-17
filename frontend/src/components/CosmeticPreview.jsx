import React from 'react'
import Card from './Card'
import { Portrait } from './PixelArt'
import { HeroBadge } from './CosmeticBits'
import { BoardFX, SkinAura, SkinSparks } from './CosmeticFX'
import { CARD_OPTIONS } from '../utils/cards.js'
import { heroOf } from '../utils/constants.js'
import { skinPortrait } from '../utils/cosmeticLook.js'
import { useLanguage } from '../context/LanguageContext'

// A real card of the game, to show a frame on it
const SAMPLE_CARD = CARD_OPTIONS.P1.find(card => card.rarity === 'RARE') || CARD_OPTIONS.P1[0]

/** The item as it looks in a match, drawn by the same pieces the board uses. */
export default function CosmeticPreview({ item }) {
  const { tr, language } = useLanguage()

  switch (item.type) {
    case 'CARD_FRAME':
      return (
        <div className="preview-frame" data-frame={item.id}>
          <Card card={{ ...SAMPLE_CARD, id: 'p1_preview' }} inert />
        </div>
      )
    case 'HERO_SKIN': {
      const hero = heroOf(item.hero)
      return (
        <div className="preview-skin" data-skin={item.id}>
          {hero && (
            <div className="preview-skin-stage">
              <SkinAura skin={item.id} />
              <Portrait who={skinPortrait(item.id, hero.portrait)} mood="smug" face className="hero-img" />
              <SkinSparks skin={item.id} />
            </div>
          )}
        </div>
      )
    }
    case 'BOARD':
      return (
        <div className="preview-board" data-board={item.id}>
          <BoardFX board={item.id} />
          <span className="preview-lane" />
          <span className="preview-lane" />
        </div>
      )
    case 'TITLE':
      return (
        <div className="preview-title">
          <span className="hero-name">{tr(heroOf('WARRIOR').name)}</span>
          <span className="hero-title">{item.name[language] || item.name.pt}</span>
        </div>
      )
    case 'BADGE':
      return <div className="preview-badge"><HeroBadge id={item.id} /></div>
    default:
      return null
  }
}
