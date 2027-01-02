import React, { useEffect, useState } from 'react'
import { useLanguage } from '../context/LanguageContext'
import { HoloSpot, holograms, useHolograms } from '../holograms/index.js'
import { heroOf } from '../utils/constants.js'
import { itemOf, skinPortrait, useCosmetics } from '../utils/cosmetics.js'
import { HeroBadge, HeroTitle } from './CosmeticBits.jsx'
import CosmeticPreview, { HeroStrip } from './CosmeticPreview.jsx'
import Icon from './icons.jsx'
import ItemName from './ItemName.jsx'
import '../styles/hero-stage.css'

const KEY = 'deck-look' // what the hero on show answers to among the holograms

/**
 * The whole look of a deck put together, changing as it is chosen: the hero in the skin and with the weapon,
 * standing in the board's hall, a card in the frame, the seal by the name and the title under it.
 * items: the item of each place. trying: the locked ones to see on the hero, by type, in the place of the chosen ones.
 */
export default function DeckLookStage({ heroId, items, trying, onStop }) {
  const { t, tr, language } = useLanguage()
  const { catalog } = useCosmetics()
  const hero = heroOf(heroId)
  const worn = (type) => trying[type]?.id || items[`${type}:${heroId}`] || null
  const tried = Object.values(trying)
  const skin = worn('HERO_SKIN'), weapon = worn('HERO_WEAPON')
  const title = itemOf(catalog, items.TITLE)

  // The drawing stands in until the hologram is up, or for good where there are none
  const holo = useHolograms(true)
  const [standing, setStanding] = useState(false)
  useEffect(() => {
    if (!holo) { setStanding(false); return }
    // Once up it stays: another skin or weapon only changes the figure
    const look = setInterval(() => { if (holograms.hasHero(KEY)) setStanding(true) }, 150)
    return () => clearInterval(look)
  }, [holo])

  return (
    <section className="look-stage panel" aria-label={t('setup.lookPreview')}>
      <div className={`look-scene ${standing ? 'is-standing' : ''}`}>
        <CosmeticPreview item={{ type: 'BOARD', id: items.BOARD }} />
        <span className="hero-altar" aria-hidden="true" />
        <div className="look-hero" aria-hidden="true">
          <HeroStrip id={skin || weapon || `skin_${hero.portrait}`} />
          {skin && weapon && <span className="look-hero-weapon"><HeroStrip id={weapon} /></span>}
        </div>
        <HoloSpot portrait={skinPortrait(skin, hero.portrait)} name={KEY} skin={skin} weapon={weapon} side="mine" z={120} />
        <div className="look-card" aria-hidden="true"><CosmeticPreview item={{ type: 'CARD_FRAME', id: items.CARD_FRAME }} /></div>
      </div>
      <div className={`look-plate ${tried.length ? 'is-trying' : ''}`} role="status">
        {tried.length ? (
          <>
            <p><Icon name="lock" /> {t('setup.lookTrying')} {tried.map((item, i) => <React.Fragment key={item.id}>{i > 0 && ' + '}<ItemName item={item} /></React.Fragment>)}</p>
            <button type="button" className="btn btn-small" data-sfx="back" onClick={onStop}>{t('setup.lookStop')}</button>
          </>
        ) : (
          <>
            <span className="hero-name">
              <HeroBadge id={items.BADGE} label={itemOf(catalog, items.BADGE)?.name[language]} />{tr(hero.name)}
            </span>
            <HeroTitle id={title?.id}>{title && (title.name[language] || title.name.pt)}</HeroTitle>
          </>
        )}
      </div>
    </section>
  )
}
