import React, { useEffect, useRef, useState } from 'react'
import { CARD_OPTIONS, heroOf } from '../utils/constants.js'
import { useLanguage } from '../context/LanguageContext'
import { cosmetics, useCosmetics } from '../utils/cosmetics.js'
import { averageMana, startSlot } from '../utils/deckStats.js'
import { HeroStrip } from './CosmeticPreview.jsx'
import DeckPreview, { heroLook } from './DeckPreview.jsx'
import Icon from './icons.jsx'
import { Portrait } from './PixelArt.jsx'
import '../styles/presets.css'

const LAST_SLOT = 'neverlucky.lastDeckSlot'
const readSlot = () => {
  try { return Number(localStorage.getItem(LAST_SLOT)) || null } catch { return null }
}
const keepSlot = (slot) => {
  try { localStorage.setItem(LAST_SLOT, String(slot)) } catch { /* no storage: opens on the first deck */ }
}

const NEXT = { ArrowDown: 1, ArrowRight: 1, ArrowUp: -1, ArrowLeft: -1 }

/**
 * The saved decks as a shelf of small tiles, one per slot, beside the wide preview of the chosen one.
 * `actions(preset, slot)` gives the buttons of the preview; `preset` is undefined for an empty slot.
 */
export default function DeckGallery({ slots, presets, usable, preferEmpty = false, emptyNote, actions }) {
  const { t, tr } = useLanguage()
  const { equipped } = useCosmetics()
  const [chosen, setChosen] = useState(null)
  const [remembered] = useState(readSlot)
  const shelf = useRef(null)
  useEffect(() => {
    cosmetics.loadCatalog().catch(() => {})
    cosmetics.loadMine().catch(() => {})
  }, [])

  const current = slots.includes(chosen) ? chosen : startSlot(slots, presets, remembered, { usable, preferEmpty })
  const preset = presets.find(p => p.slot === current)
  const choose = (slot) => {
    setChosen(slot)
    keepSlot(slot)
  }

  const onKeyDown = (event) => {
    const at = slots.indexOf(current)
    const to = event.key === 'Home' ? 0 : event.key === 'End' ? slots.length - 1
      : NEXT[event.key] ? (at + NEXT[event.key] + slots.length) % slots.length : null
    if (to === null) return
    event.preventDefault()
    choose(slots[to])
    shelf.current.children[to].focus()
  }

  return (
    <div className="deck-gallery">
      <div className="deck-shelf" role="listbox" aria-label={t('presets.shelf')} ref={shelf} onKeyDown={onKeyDown}>
        {slots.map(slot => {
          const deck = presets.find(p => p.slot === slot)
          const hero = deck && heroOf(deck.hero)
          const skin = deck && heroLook(deck, equipped).skin
          const cards = (deck?.deckCards || []).map(id => CARD_OPTIONS.P1.find(c => c.id === id)).filter(Boolean)
          const on = slot === current
          return (
            <button key={slot} type="button" role="option" aria-selected={on} tabIndex={on ? 0 : -1} data-sfx="select"
              className={`deck-tile ${on ? 'is-on' : ''} ${deck ? '' : 'empty'}`} onClick={() => choose(slot)}>
              <span className={`deck-tile-face ${hero && skin ? `is-dressed is-${hero.portrait}` : ''}`}>
                {!hero ? <Icon name="chest" /> : skin ? <HeroStrip id={skin} /> : <Portrait who={hero.portrait} face />}
              </span>
              <span className="deck-tile-text">
                <strong>{deck ? deck.name : t('presets.slot', { slot })}</strong>
                {deck ? (
                  <>
                    <small>{hero && tr(hero.className)}</small>
                    <small>{t('presets.cardCount', { count: cards.length })} · {averageMana(cards).toFixed(1)} <Icon name="mana" /></small>
                  </>
                ) : <small>{t('presets.empty')}</small>}
              </span>
              {on && <span className="deck-tile-mark"><Icon name="check" /></span>}
            </button>
          )
        })}
      </div>

      {/* An action remembers its slot: the next screen with the decks opens on the same one */}
      <div className="deck-stage" onClickCapture={() => choose(current)}>
        <DeckPreview key={current} slot={current} preset={preset} emptyNote={emptyNote}>
          {actions(preset, current)}
        </DeckPreview>
      </div>
    </div>
  )
}
