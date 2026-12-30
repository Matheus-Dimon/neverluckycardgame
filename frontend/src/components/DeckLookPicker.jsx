import React, { useEffect } from 'react'
import { useLanguage } from '../context/LanguageContext'
import Icon from './icons'
import ItemName from './ItemName'
import { cosmetics, formatPrice, skinPortrait, useCosmetics } from '../utils/cosmetics.js'
import { heroOf } from '../utils/constants.js'
import CosmeticPreview from './CosmeticPreview.jsx'
import { Portrait } from './PixelArt.jsx'
import { lookItems, savedLook, lookPlaces } from '../utils/deckLook.js'
import '../styles/presets.css'
import '../styles/cosmetics.css'
import '../styles/cosmetic-fx.css' // the palette of each skin on its portrait

// Worn hero by hero: the place names whose it is
const PER_HERO = ['HERO_SKIN', 'HERO_WEAPON']

/** The type of item each place of a deck's look takes. */
const typeOf = (place) => place.split(':')[0]

/** The picture on a tile: the weapon's strip (moving only when looked at) or the portrait in the skin. */
function Picture({ type, item, heroId }) {
  const hero = heroOf(heroId)
  if (type === 'HERO_WEAPON' && item) return <CosmeticPreview item={item} />
  if (!hero) return null
  const skin = type === 'HERO_SKIN' ? item?.id : null
  return (
    <span className="deck-pick-face" data-skin={skin || undefined}>
      <Portrait who={skinPortrait(skin, hero.portrait)} face />
    </span>
  )
}

/** The skin or giant weapon of the hero as picture tiles; the ones not owned show what they cost. */
function HeroRow({ place, items, mine, chosen, heroId, onPick }) {
  const { t, language } = useLanguage()
  const type = typeOf(place)
  const owned = (item) => !item || mine.has(item.id) || item.origin === 'FREE'
  // Nothing here sends the player to the shop: leaving would lose the deck being made
  const price = (item) => item.priceBrlCents ? formatPrice(item)
    : item.origin === 'SHOP' ? t('shop.priceUnset') : t(`shop.origin.${item.origin}`)

  return (
    <div className="deck-look-row" role="group" aria-label={t(`shop.type.${type}`)}>
      <span className="deck-look-label">{t(`shop.type.${type}`)}</span>
      {[null, ...items].map(item => {
        const locked = !owned(item)
        const on = !locked && (item?.id || null) === (chosen || null)
        const inside = (
          <>
            <span className="deck-pick-art" aria-hidden="true"><Picture type={type} item={item} heroId={heroId} /></span>
            <span className="deck-pick-name">{item ? <ItemName item={item} /> : t(`menu.hero.own.${type === 'HERO_SKIN' ? 'skin' : 'weapon'}`)}</span>
            {item && <small className="deck-pick-rarity">{t(`shop.rarity.${item.rarity}`)}</small>}
            {locked && (
              <span className="deck-pick-price">
                <Icon name="lock" /> {price(item)}
                {item.origin === 'SHOP' && <small>{t('presets.lookInShop')}</small>}
              </span>
            )}
          </>
        )
        // A locked one is not a control at all: it cannot be chosen
        return locked ? (
          <div key={item.id} className="deck-pick is-locked" title={item.description?.[language] || item.description?.pt}>
            <span className="visually-hidden">{t('presets.lookLocked')}: </span>{inside}
          </div>
        ) : (
          <button key={item?.id || 'none'} type="button" className={`deck-pick ${on ? 'is-on' : ''}`} aria-pressed={on}
            data-sfx={item ? 'equip' : 'deselect'} onClick={() => !on && onPick(item?.id || null)}>
            {inside}
          </button>
        )
      })}
    </div>
  )
}

/**
 * The look of a deck, chosen place by place while the deck is edited: the skin and weapon of its
 * hero, the frame, the board, the title, the seal and the victory. Only what the account owns (or is free) can
 * be chosen, since the server keeps nothing else (PresetService.keptLook); the skins and weapons of the hero
 * it does not own are shown locked, with their price. `value` is the list
 * "SLOT=item"; onChange gets the new one.
 */
export default function DeckLookPicker({ heroId, value, onChange }) {
  const { t } = useLanguage()
  const { catalog, owned } = useCosmetics()
  useEffect(() => {
    cosmetics.loadCatalog().catch(() => {})
    cosmetics.loadMine().catch(() => {})
  }, [])

  const mine = new Set(owned.map(o => o.itemId))
  const chosen = lookItems(value)
  const optionsOf = (place) => catalog.filter(item => `${item.type}${PER_HERO.includes(item.type) ? `:${item.hero}` : ''}` === place
    && (mine.has(item.id) || item.origin === 'FREE'))
  const pick = (place, itemId) => {
    onChange(savedLook({ ...chosen, [place]: itemId }, heroId))
  }

  // Every skin and weapon of this hero, owned or not
  const heroItems = (place) => catalog.filter(item => PER_HERO.includes(item.type) && `${item.type}:${item.hero}` === place)
  const places = lookPlaces(heroId).filter(place => (PER_HERO.includes(typeOf(place)) ? heroItems(place) : optionsOf(place)).length)

  return (
    <div className="deck-look panel-flat">
      <h3><Icon name="star" /> {t('presets.lookTitle')}</h3>
      <p>{t('presets.lookDetails')}</p>
      {places.length === 0 && <p className="preset-look-none">{t('presets.lookNothing')}</p>}
      {places.map(place => PER_HERO.includes(typeOf(place)) ? (
        <HeroRow key={place} place={place} items={heroItems(place)} mine={mine} chosen={chosen[place]} heroId={heroId}
          onPick={id => pick(place, id)} />
      ) : (
        <div className="deck-look-row" key={place} role="group" aria-label={t(`shop.type.${typeOf(place)}`)}>
          <span className="deck-look-label">{t(`shop.type.${typeOf(place)}`)}</span>
          {[null, ...optionsOf(place)].map(item => {
            const on = (item?.id || null) === (chosen[place] || null)
            return (
              <button
                type="button"
                key={item?.id || 'none'}
                className={`btn btn-small ${on ? 'is-on' : ''}`}
                aria-pressed={on}
                data-sfx={item ? 'equip' : 'deselect'}
                onClick={() => !on && pick(place, item?.id || null)}
              >
                {item ? <ItemName item={item} /> : t('presets.lookPlain')}
              </button>
            )
          })}
        </div>
      ))}
    </div>
  )
}
