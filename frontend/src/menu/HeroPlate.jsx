import React, { useEffect } from 'react'
import Icon from '../components/icons'
import ItemName from '../components/ItemName'
import { WORN, wearable } from './wardrobe.js'

/*
 * The plate of the hero who was touched in the hall of the menu: who they are, and what they wear, which is
 * changed right here among what the player has. What they do not have is in the shop.
 */
export default function HeroPlate({ hero, look, worn, put, refused, onShop, onClose, t, tr }) {
  useEffect(() => {
    const shut = (event) => { if (event.key === 'Escape') onClose() }
    window.addEventListener('keydown', shut)
    return () => window.removeEventListener('keydown', shut)
  }, [onClose])

  return (
    <section className="menu-plate" aria-label={tr(hero.name)}>
      <header>
        <p><strong>{tr(hero.name)}</strong> {tr(hero.className)}</p>
        <button type="button" className="btn btn-small" onClick={onShop}><Icon name="coins" /> {t('menu.hero.shop')}</button>
        <button type="button" className="menu-plate-shut" data-sfx="back" aria-label={t('menu.hero.close')} onClick={onClose}><Icon name="close" /></button>
      </header>
      {Object.entries(WORN).map(([kind, type]) => {
        const all = wearable(worn, type, hero.id), at = Math.max(0, all.findIndex(item => (item?.id || null) === look[kind])), item = all[at]
        const turn = (by) => put(`${type}:${hero.id}`, all[(at + by + all.length) % all.length]?.id || null)
        const label = t(`menu.hero.${kind}`)
        return (
          <div className="menu-plate-row" key={kind} role="group" aria-label={label}>
            <span className="menu-plate-place">{label}</span>
            <button type="button" className="menu-plate-turn" data-sfx="equip" disabled={all.length < 2} aria-label={t('menu.hero.before', { place: label })} onClick={() => turn(-1)}><Icon name="back" /></button>
            <strong aria-live="polite">{item ? <ItemName item={item} /> : t(`menu.hero.own.${kind}`)}</strong>
            <button type="button" className="menu-plate-turn" data-sfx="equip" disabled={all.length < 2} aria-label={t('menu.hero.next', { place: label })} onClick={() => turn(1)}><Icon name="next" /></button>
          </div>
        )
      })}
      {refused && <p className="menu-plate-refused" role="alert">{t('menu.hero.refused')}</p>}
    </section>
  )
}
