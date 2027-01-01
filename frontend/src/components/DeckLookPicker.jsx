import React from 'react'
import { useLanguage } from '../context/LanguageContext'
import Icon from './icons'
import ItemName from './ItemName'
import { formatPrice, useCosmetics } from '../utils/cosmetics.js'
import { heroOf } from '../utils/constants.js'
import CosmeticPreview from './CosmeticPreview.jsx'
import { lookItems, savedLook, lookPlaces } from '../utils/deckLook.js'
import '../styles/presets.css'
import '../styles/cosmetics.css'

// Worn hero by hero: the place names whose it is
const PER_HERO = ['HERO_SKIN', 'HERO_WEAPON']
const OWN = { HERO_SKIN: 'menu.hero.own.skin', HERO_WEAPON: 'menu.hero.own.weapon' }

/** The type of item each place of a deck's look takes. */
const typeOf = (place) => place.split(':')[0]

/** What goes in one place of the look, as picture tiles; the first one is nothing put on. */
function LookRow({ type, items, owned, chosen, heroId, onPick, trying, onTry }) {
  const { t, language } = useLanguage()
  // Nothing here sends the player to the shop: leaving would lose the deck being made
  const price = (item) => item.priceBrlCents ? formatPrice(item)
    : item.origin === 'SHOP' ? t('shop.priceUnset') : t(`shop.origin.${item.origin}`)
  // The hero as they were made has a picture too
  const plain = { type, id: PER_HERO.includes(type) ? `skin_${heroOf(heroId).portrait}` : undefined }

  return (
    <div className="deck-look-row" data-type={type} role="group" aria-label={t(`shop.type.${type}`)}>
      <span className="deck-look-label">{t(`shop.type.${type}`)}</span>
      {[null, ...items].map(item => {
        const locked = !!item && !owned(item)
        const on = !locked && (item?.id || null) === (chosen || null)
        const seen = locked && trying === item.id
        const inside = (
          <>
            <span className="deck-pick-art" aria-hidden="true"><CosmeticPreview item={item || plain} heroId={heroId} /></span>
            <span className="deck-pick-name">{item ? <ItemName item={item} /> : t(OWN[type] || 'presets.lookPlain')}</span>
            {item && <small className="deck-pick-rarity">{t(`shop.rarity.${item.rarity}`)}</small>}
            {locked && (
              <span className="deck-pick-price">
                <Icon name="lock" /> {price(item)}
                {item.origin === 'SHOP' && <small>{t('presets.lookInShop')}</small>}
              </span>
            )}
          </>
        )
        // A locked one cannot be chosen: touching it only shows it on the hero (DeckLookStage)
        return locked ? (
          <button key={item.id} type="button" className={`deck-pick is-locked ${seen ? 'is-seen' : ''}`} data-sfx="select"
            title={item.description?.[language] || item.description?.pt} onClick={() => onTry(seen ? null : item)}>
            <span className="visually-hidden">{t('presets.lookLocked')}: </span>{inside}
          </button>
        ) : (
          // While a locked one is being looked at, touching the chosen one goes back to it
          <button key={item?.id || 'none'} type="button" className={`deck-pick ${on ? 'is-on' : ''}`} aria-pressed={on}
            data-sfx={item ? 'equip' : 'deselect'} onClick={() => (on ? onTry(null) : onPick(item?.id || null))}>
            {inside}
          </button>
        )
      })}
    </div>
  )
}

/**
 * The look of a deck, chosen place by place on the screen of the editing that is only for it (LookSetup): the
 * skin and weapon of its hero, the frame, the board, the title, the seal and the victory, each with its picture.
 * The only place of the game where looks are chosen. Only what the account owns, has for the day (a trial) or is
 * free can be chosen, since the server keeps nothing else (PresetService.keptLook); the skins and weapons of the
 * hero it does not own are shown locked, with their price, and can only be looked at. `value` is the list
 * "SLOT=item"; onChange gets the new one. trying: the id of the locked one being looked at; onTry gets its item, or null.
 */
export default function DeckLookPicker({ heroId, value, onChange, trying, onTry }) {
  const { t } = useLanguage()
  const { catalog, owned, trials } = useCosmetics()

  const mine = new Set([...owned, ...trials.filter(trial => Date.parse(trial.expiresAt) > Date.now())].map(one => one.itemId))
  const isMine = (item) => mine.has(item.id) || item.origin === 'FREE'
  const chosen = lookItems(value)
  const itemsOf = (place) => catalog.filter(item => (PER_HERO.includes(item.type)
    ? `${item.type}:${item.hero}` === place // every skin and weapon of this hero, owned or not
    : item.type === place && isMine(item)))
  const places = lookPlaces(heroId).map(place => [place, itemsOf(place)]).filter(([, items]) => items.length)

  return (
    <div className="deck-look panel-flat">
      {places.length === 0 && <p className="preset-look-none">{t('presets.lookNothing')}</p>}
      {places.map(([place, items]) => (
        <LookRow key={place} type={typeOf(place)} items={items} owned={isMine} chosen={chosen[place]} heroId={heroId}
          onPick={id => onChange(savedLook({ ...chosen, [place]: id }, heroId))} trying={trying} onTry={onTry} />
      ))}
    </div>
  )
}
