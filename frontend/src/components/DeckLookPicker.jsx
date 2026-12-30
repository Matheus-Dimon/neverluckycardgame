import React, { useEffect } from 'react'
import { useLanguage } from '../context/LanguageContext'
import Icon from './icons'
import ItemName from './ItemName'
import { cosmetics, useCosmetics } from '../utils/cosmetics.js'
import { lookItems, lookPlaces } from '../utils/deckLook.js'
import '../styles/presets.css'

// Worn hero by hero: the place names whose it is
const PER_HERO = ['HERO_SKIN', 'HERO_WEAPON']

/** The type of item each place of a deck's look takes. */
const typeOf = (place) => place.split(':')[0]

/**
 * The look of a deck, chosen place by place while the deck is edited: the skin and weapon of its
 * hero, the frame, the board, the title, the seal and the victory. Only what the account owns (or is free) is
 * offered, since the server keeps nothing else (PresetService.keptLook). `value` is the list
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
    const next = { ...chosen, [place]: itemId }
    if (!itemId) delete next[place]
    onChange(lookPlaces(heroId).filter(p => next[p]).map(p => `${p}=${next[p]}`))
  }

  const places = lookPlaces(heroId).filter(place => optionsOf(place).length)

  return (
    <div className="deck-look panel-flat">
      <h3><Icon name="star" /> {t('presets.lookTitle')}</h3>
      <p>{t('presets.lookDetails')}</p>
      {places.length === 0 && <p className="preset-look-none">{t('presets.lookNothing')}</p>}
      {places.map(place => (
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
