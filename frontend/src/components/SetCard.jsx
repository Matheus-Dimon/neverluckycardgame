import React from 'react'
import { useLanguage } from '../context/LanguageContext'
import { formatPrice, itemOf, paletteOfSet, useCosmetics } from '../utils/cosmetics'
import CosmeticPreview from './CosmeticPreview'
import FxRim from './FxRim.jsx'
import Icon from './icons'
import ItemName from './ItemName'
import '../styles/sets.css'

/** A matching set in the shop: the look and the frame over the board, as they are seen together in a match. */
export default function SetCard({ set, canBuy, ownedIds, inUse, busy, onBuy, onWear }) {
  const { t } = useLanguage()
  const { catalog } = useCosmetics()
  const items = set.items.map(id => itemOf(catalog, id)).filter(Boolean)
  const piece = (type) => items.find(item => item.type === type)
  const skin = piece('HERO_SKIN'), frame = piece('CARD_FRAME'), board = piece('BOARD')
  if (!skin || !frame || !board) return null
  const has = items.filter(item => ownedIds.has(item.id)).length
  const wearing = items.every(item => inUse.has(item.id))
  const apart = items.reduce((sum, item) => sum + item.priceBrlCents, 0)

  return (
    <article className={`panel shop-item set-item rarity-${skin.rarity.toLowerCase()}`}>
      <FxRim />
      <div className="shop-preview set-preview">
        <CosmeticPreview item={board} />
        <div className="set-pieces">
          <CosmeticPreview item={skin} />
          <CosmeticPreview item={frame} />
        </div>
      </div>
      <div className="shop-item-text">
        <h4><span className="set-name" data-palette={paletteOfSet(set.id)}>{t(`sets.names.${set.id}`)}</span></h4>
        <ul className="set-list">
          {items.map(item => (
            <li key={item.id}><ItemName item={item} /> {ownedIds.has(item.id) && <Icon name="check" />}</li>
          ))}
        </ul>
        {has > 0 && has < items.length && <p>{t('sets.has', { count: has, total: items.length })}</p>}
      </div>
      <footer className="shop-item-actions">
        {has === items.length ? (
          <>
            <span className="shop-owned"><Icon name="check" /> {t(wearing ? 'shop.wearing' : 'shop.owned')}</span>
            {!wearing && <button type="button" className="btn btn-small" disabled={busy} onClick={onWear}>{t('sets.equip')}</button>}
          </>
        ) : (
          <>
            <span className="shop-price">{formatPrice(set)} <small className="set-apart">{t('sets.apart', { price: formatPrice({ priceBrlCents: apart }) })}</small></span>
            {canBuy && set.onSale
              ? <button type="button" className="btn btn-small" onClick={onBuy}>{t('shop.buy', { price: formatPrice(set) })}</button>
              : <button type="button" className="btn btn-small" disabled title={t('shop.soonNote')}>{t('shop.soon')}</button>}
          </>
        )}
      </footer>
    </article>
  )
}
