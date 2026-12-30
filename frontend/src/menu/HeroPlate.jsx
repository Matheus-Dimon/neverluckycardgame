import React, { useEffect } from 'react'
import Icon from '../components/icons'
import ItemName from '../components/ItemName'
import { itemOf } from '../utils/cosmetics.js'

/*
 * The plate of the hero who was touched in the hall of the menu: who they are and what they wear. Clothes are
 * chosen in one place only, the editing of a deck, and the plate takes the player there.
 */
export default function HeroPlate({ hero, look, catalog, onDecks, onShop, onClose, t, tr }) {
  useEffect(() => {
    const shut = (event) => { if (event.key === 'Escape') onClose() }
    window.addEventListener('keydown', shut)
    return () => window.removeEventListener('keydown', shut)
  }, [onClose])

  return (
    <section className="menu-plate" aria-label={tr(hero.name)}>
      <header>
        <p><strong>{tr(hero.name)}</strong> {tr(hero.className)}</p>
        <button type="button" className="menu-plate-shut" data-sfx="back" aria-label={t('menu.hero.close')} onClick={onClose}><Icon name="close" /></button>
      </header>
      {['skin', 'weapon'].map(kind => {
        const item = itemOf(catalog, look[kind])
        return (
          <p className="menu-plate-row" key={kind}>
            <span>{t(`menu.hero.${kind}`)}</span>
            <strong>{item ? <ItemName item={item} /> : t(`menu.hero.own.${kind}`)}</strong>
          </p>
        )
      })}
      <div className="menu-plate-ways">
        <button type="button" className="btn btn-small" onClick={onDecks}><Icon name="chest" /> {t('menu.hero.decks')}</button>
        <button type="button" className="btn btn-small" onClick={onShop}><Icon name="coins" /> {t('menu.hero.shop')}</button>
      </div>
    </section>
  )
}
