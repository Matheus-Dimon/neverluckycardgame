import React, { useEffect, useRef, useState } from 'react'
import { useLanguage } from '../context/LanguageContext'
import { copyKeys, dropAt, moveCard } from '../utils/deckOrder.js'
import { showClassArt } from '../utils/helpers.js'
import Icon from './icons.jsx'

const EDGE = 60, STEP = 9 // px from the edge where the list begins to roll, and how much at a time

/** What rolls when the list is longer than its place: the panel, or the page on a phone. */
function rollerOf(el) {
  for (let at = el; at && at !== document.body; at = at.parentElement) {
    if (at.scrollHeight > at.clientHeight + 1 && /auto|scroll/.test(getComputedStyle(at).overflowY)) return at
  }
  return document.scrollingElement
}

/**
 * The chosen cards, in the order they are drawn. A card changes place by its handle (mouse or finger) or by the
 * two arrows (also from the keyboard), and the cross takes out that copy alone. `stats(card)`: its numbers.
 */
export default function DeckList({ ids, cardOf, stats, locked, onChange }) {
  const { t, tr } = useLanguage()
  const list = useRef(null)
  const held = useRef(null) // { from, to, y, frame }
  const [drag, setDrag] = useState(null) // { from, to }, as drawn
  useEffect(() => () => cancelAnimationFrame(held.current?.frame), [])

  const over = (y) => {
    const rows = [...list.current.children]
    const at = rows.findIndex(row => y < row.getBoundingClientRect().bottom)
    return at < 0 ? rows.length - 1 : at
  }
  const follow = () => {
    const now = held.current
    if (!now) return
    const roller = rollerOf(list.current), page = roller === document.scrollingElement
    const box = page ? { top: 0, bottom: window.innerHeight } : roller.getBoundingClientRect()
    if (now.y < box.top + EDGE) roller.scrollTop -= STEP
    else if (now.y > box.bottom - EDGE) roller.scrollTop += STEP
    const to = over(now.y)
    if (to !== now.to) {
      now.to = to
      setDrag({ from: now.from, to })
    }
    now.frame = requestAnimationFrame(follow)
  }
  const take = (event, from) => {
    if (locked || event.button > 0) return
    event.preventDefault()
    event.currentTarget.setPointerCapture(event.pointerId)
    held.current = { from, to: from, y: event.clientY }
    setDrag({ from, to: from })
    held.current.frame = requestAnimationFrame(follow)
  }
  const move = (event) => { if (held.current) held.current.y = event.clientY }
  const leave = (keep) => {
    const now = held.current
    if (!now) return
    cancelAnimationFrame(now.frame)
    held.current = null
    setDrag(null)
    if (keep && now.to !== now.from) onChange(moveCard(ids, now.from, now.to))
  }

  const keys = copyKeys(ids)
  return (
    <ol className={`selected-cards-list ${drag ? 'is-sorting' : ''}`} ref={list}>
      {ids.map((id, i) => {
        const card = cardOf(id), name = tr(card?.name) || id
        const mark = !drag ? '' : i === drag.from ? 'is-held' : i === drag.to ? (drag.to > drag.from ? 'takes-after' : 'takes-before') : ''
        return (
          <li key={keys[i]} className={`selected-card-item record ${mark}`}>
            <span className="selected-card-grip" title={t('setup.deckDrag')} aria-hidden="true" data-sfx="none"
              onPointerDown={event => take(event, i)} onPointerMove={move} onPointerUp={() => leave(true)} onPointerCancel={() => leave(false)}>
              <i /><b>{i + 1}</b>
            </span>
            <div className="selected-card-image">
              {card && <img src={card.image} alt="" draggable={false} onError={showClassArt(card.type)} />}
            </div>
            <div className="selected-card-info">
              <div className="selected-card-name">{name}</div>
              <div className="selected-card-stats">{card && stats(card)}</div>
            </div>
            <span className="selected-card-moves">
              <button type="button" className="btn btn-small" data-sfx="select" disabled={locked || i === 0}
                aria-label={t('setup.deckEarlier', { name })} title={t('setup.deckEarlier', { name })} onClick={() => onChange(moveCard(ids, i, i - 1))}><Icon name="chevronUp" /></button>
              <button type="button" className="btn btn-small" data-sfx="select" disabled={locked || i === ids.length - 1}
                aria-label={t('setup.deckLater', { name })} title={t('setup.deckLater', { name })} onClick={() => onChange(moveCard(ids, i, i + 1))}><Icon name="chevronDown" /></button>
            </span>
            <button type="button" className="btn btn-small selected-card-out" data-sfx="deselect" disabled={locked}
              aria-label={t('setup.deckTakeOne', { name })} title={t('setup.deckTakeOne', { name })} onClick={() => onChange(dropAt(ids, i))}><Icon name="close" /></button>
          </li>
        )
      })}
    </ol>
  )
}
