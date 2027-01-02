import React, { useState } from 'react'
import { useLanguage } from '../context/LanguageContext'
import Icon from './icons'
import ItemName from './ItemName'
import { formatPrice, useCosmetics } from '../utils/cosmetics.js'
import { heroOf } from '../utils/constants.js'
import CosmeticPreview from './CosmeticPreview.jsx'
import { lookItems, savedLook, lookPlaces } from '../utils/deckLook.js'
import { suitsOf } from '../holograms/weapons.js'
import '../styles/presets.css'
import '../styles/cosmetics.css'

// Worn hero by hero: the place names whose it is
const PER_HERO = ['HERO_SKIN', 'HERO_WEAPON']
const OWN = { HERO_SKIN: 'menu.hero.own.skin', HERO_WEAPON: 'menu.hero.own.weapon' }

/* The tabs: who goes to the field and with what in hand, in one place; what is round them; and what is said of the player */
const TABS = [
  { id: 'hero', icon: 'helm', types: ['HERO_SKIN', 'HERO_WEAPON'] },
  { id: 'table', icon: 'cards', types: ['CARD_FRAME', 'BOARD'] },
  { id: 'player', icon: 'star', types: ['TITLE', 'BADGE', 'VICTORY_ANIMATION'] },
]

/** The type of item each place of a deck's look takes. */
const typeOf = (place) => place.split(':')[0]

/** What goes in one place of the look, as picture tiles; the first one is nothing put on. suits: the ids made for the skin that is seen. */
function LookRow({ type, items, owned, chosen, heroId, onPick, trying, onTry, suits = [] }) {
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
        const fits = !!item && suits.includes(item.id)
        const inside = (
          <>
            <span className="deck-pick-art" aria-hidden="true"><CosmeticPreview item={item || plain} heroId={heroId} /></span>
            <span className="deck-pick-name">{item ? <ItemName item={item} /> : t(OWN[type] || 'presets.lookPlain')}</span>
            {fits && <small className="deck-pick-suits">{t('presets.lookSuits')}</small>}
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
          <button key={item.id} type="button" className={`deck-pick is-locked ${seen ? 'is-seen' : ''} ${fits ? 'is-suited' : ''}`} data-sfx="select"
            title={item.description?.[language] || item.description?.pt} onClick={() => onTry(type, seen ? null : item)}>
            <span className="visually-hidden">{t('presets.lookLocked')}: </span>{inside}
          </button>
        ) : (
          // While a locked one is being looked at, touching the chosen one goes back to it
          <button key={item?.id || 'none'} type="button" className={`deck-pick ${on ? 'is-on' : ''} ${fits ? 'is-suited' : ''}`} aria-pressed={on}
            data-sfx={item ? 'equip' : 'deselect'} onClick={() => (on ? onTry(type, null) : onPick(item?.id || null))}>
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
 * "SLOT=item"; onChange gets the new one, and the type that changed. trying: the locked ones being looked at, by
 * type; onTry gets a type and its item, or null. The skins and the weapons share a tab, and the weapons made to go
 * with the skin that is seen come first, and say so.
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
  const tabs = TABS.filter(({ types }) => places.some(([place]) => types.includes(typeOf(place))))
  const [asked, setAsked] = useState('hero')
  const tab = tabs.find(({ id }) => id === asked) || tabs[0]

  const skin = trying.HERO_SKIN?.id || chosen[`HERO_SKIN:${heroId}`] || null
  const suits = suitsOf(heroOf(heroId).portrait, skin)
  const sorted = (items) => [...items].sort((a, b) => suits.includes(b.id) - suits.includes(a.id)) // (the rest as they were)

  return (
    <div className="deck-look panel-flat">
      {places.length === 0 && <p className="preset-look-none">{t('presets.lookNothing')}</p>}
      {tabs.length > 1 && (
        <div className="deck-tabs deck-look-tabs" role="tablist" aria-label={t('presets.look')}>
          {tabs.map(({ id, icon }) => (
            <button key={id} type="button" role="tab" aria-selected={id === tab.id} data-sfx="select"
              className={`btn btn-small ${id === tab.id ? 'active' : ''}`} onClick={() => setAsked(id)}>
              <Icon name={icon} /> {t(`presets.lookTab.${id}`)}
            </button>
          ))}
        </div>
      )}
      {places.filter(([place]) => tab.types.includes(typeOf(place))).map(([place, items]) => {
        const type = typeOf(place), armed = type === 'HERO_WEAPON'
        return (
          <LookRow key={place} type={type} items={armed ? sorted(items) : items} suits={armed ? suits : []} owned={isMine} chosen={chosen[place]} heroId={heroId}
            onPick={id => onChange(savedLook({ ...chosen, [place]: id }, heroId), type)} trying={trying[type]?.id} onTry={onTry} />
        )
      })}
    </div>
  )
}
