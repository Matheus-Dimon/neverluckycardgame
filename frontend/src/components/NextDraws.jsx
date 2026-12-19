import React, { useState } from 'react'
import { useLanguage } from '../context/LanguageContext'
import { isSpell } from '../utils/cards'
import { upcomingCards } from '../utils/nextDraws.js'
import useInfo from '../hooks/useInfo.js'
import CardTooltip from './CardTooltip'
import Icon from './icons'

const SHOWN = 6
const KEY = 'nl.nextDraws.open'

function startsOpen() {
  try {
    const saved = localStorage.getItem(KEY)
    if (saved != null) return saved === '1'
  } catch {}
  return window.innerWidth >= 900 // on a phone it starts closed, over the field it would hide cards
}

function Row({ card, index }) {
  const { tr } = useLanguage()
  const [info, handlers] = useInfo({ inert: true })
  const spell = isSpell(card)
  return (
    <li className="next-draw" {...handlers}>
      <span className="next-draw-order">{index + 1}</span>
      <span className="next-draw-cost">{card.mana}</span>
      {card.image && <img className="next-draw-art" src={card.image} alt="" draggable={false} />}
      <span className="next-draw-name">{tr(card.name)}</span>
      {spell
        ? <Icon name="rune" className="next-draw-spell" />
        : <span className="next-draw-stats">{card.attack ?? 0}/{card.defense ?? 0}</span>}
      {info && <CardTooltip card={card} anchor={info} />}
    </li>
  )
}

/** Beside the battlefield: the next cards to draw, folded into a tab when the player wants. */
export default function NextDraws({ player, deckIds }) {
  const { t } = useLanguage()
  const [open, setOpen] = useState(startsOpen)
  const cards = upcomingCards(player, deckIds)
  const left = player?.deckSize ?? player?.deck?.length ?? 0
  const toggle = () => setOpen(was => {
    try { localStorage.setItem(KEY, was ? '0' : '1') } catch {}
    return !was
  })

  return (
    <aside className={`next-draws panel${open ? ' is-open' : ''}`} aria-label={t('gameUI.nextDraws')}>
      <button type="button" className="next-draws-head" onClick={toggle} aria-expanded={open}
        title={open ? t('gameUI.nextDrawsHide') : t('gameUI.nextDrawsShow')}>
        <Icon name="cards" />
        {open && <span className="next-draws-title">{t('gameUI.nextDraws')}</span>}
        <span className="next-draws-count">{left}</span>
        <Icon name={open ? 'next' : 'back'} className="next-draws-fold" />
      </button>
      {open && (
        cards.length
          ? <ol className="next-draws-list">{cards.slice(0, SHOWN).map((card, i) => <Row key={i} card={card} index={i} />)}</ol>
          : <p className="next-draws-empty">{left ? t('gameUI.nextDrawsUnknown') : t('gameUI.nextDrawsEmpty')}</p>
      )}
      {open && cards.length > SHOWN && <p className="next-draws-more">{t('gameUI.nextDrawsMore', { count: cards.length - SHOWN })}</p>}
    </aside>
  )
}
