import React, { useEffect, useId, useRef, useState } from 'react'
import { useLanguage } from '../context/LanguageContext'
import { formatPrice } from '../utils/cosmetics'
import Icon from './icons'

/** One category of the shop: a closed door with what is behind it told on the front. */
function Shelf({ shelf, open, onToggle }) {
  const { t } = useLanguage()
  const { icon, title, count, owned, from } = shelf
  const box = useRef(null), id = useId()
  // The one that closed above took its height away: the title that was touched stays in sight
  useEffect(() => {
    if (open && box.current.getBoundingClientRect().top < 0) box.current.scrollIntoView({ block: 'start' })
  }, [open])
  const facts = [
    count > 0 && t(count === 1 ? 'shop.shelf.one' : 'shop.shelf.count', { count }),
    owned > 0 && t('shop.shelf.owned', { count: owned }),
  ].filter(Boolean)
  return (
    <section ref={box} className={`shop-shelf ${open ? 'is-open' : ''}`}>
      <h3>
        <button type="button" className="shop-shelf-door" aria-expanded={open} aria-controls={open ? id : undefined} data-sfx={open ? 'back' : 'select'} onClick={onToggle}>
          <Icon name={icon} />
          <span className="shop-shelf-name">{title}</span>
          <span className="shop-shelf-facts">{facts.join(' · ')}</span>
          {from > 0 && <span className="shop-shelf-from">{t('shop.shelf.from', { price: formatPrice({ priceBrlCents: from }) })}</span>}
          <span className="shop-shelf-mark" aria-hidden="true"><Icon name="next" /></span>
        </button>
      </h3>
      {open && <div className="shop-shelf-inside" id={id}>{shelf.render()}</div>}
    </section>
  )
}

/**
 * The categories of the shop, all closed to begin with; opening one closes the other. What is in a closed
 * one is not even made: no picture is downloaded and nothing moves behind a door.
 * shelves: { id, icon, title, count, owned, from (cents), render }.
 */
export default function ShopShelves({ shelves, onTurn }) {
  const [open, setOpen] = useState(null)
  return (
    <div className="shop-shelves">
      {shelves.map(shelf => (
        <Shelf key={shelf.id} shelf={shelf} open={open === shelf.id} onToggle={() => { onTurn?.(); setOpen(at => (at === shelf.id ? null : shelf.id)) }} />
      ))}
    </div>
  )
}
