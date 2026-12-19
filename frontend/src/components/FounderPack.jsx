import React, { useEffect, useState } from 'react'
import { useLanguage } from '../context/LanguageContext'
import { shopAPI } from '../utils/api'
import { formatPrice, itemOf, useCosmetics } from '../utils/cosmetics'
import CosmeticPreview from './CosmeticPreview'
import Icon from './icons'
import FxRim from './FxRim.jsx'

/**
 * The founder pack: its exclusive items, the name in the credits, the window of the sale and how
 * many founders there are. A "few left" appears only when the owner set a real limit.
 */
export default function FounderPack({ pack, canBuy, owned, onBuy }) {
  const { t, language } = useLanguage()
  const { catalog } = useCosmetics()
  const [founders, setFounders] = useState(null)
  const [showCredits, setShowCredits] = useState(false)

  useEffect(() => {
    shopAPI.founders().then(setFounders).catch(() => {})
  }, [])

  const items = pack.items.map(id => itemOf(catalog, id)).filter(Boolean)
  const date = (iso) => new Date(iso).toLocaleDateString(language === 'pt' ? 'pt-BR' : 'en-US')
  const notYet = pack.saleStart && Date.parse(pack.saleStart) > Date.now()

  return (
    <section className="panel founder-pack">
      <FxRim />
      <div className="founder-text">
        <h3><Icon name="star" /> {t('founder.title')}</h3>
        <p>{t('founder.text')}</p>
        <ul>
          {items.map(item => <li key={item.id}>{item.name[language] || item.name.pt}</li>)}
          <li>{t('founder.credits')}</li>
        </ul>
        <p className="founder-facts">
          {founders && <span>{t('founder.count', { count: founders.count })}</span>}
          {pack.remaining != null && <span>{t('founder.remaining', { count: pack.remaining, limit: pack.limit })}</span>}
          <span>
            {notYet ? t('founder.startsOn', { date: date(pack.saleStart) })
              : pack.saleEnd ? t('founder.endsOn', { date: date(pack.saleEnd) })
              : t('founder.noEnd')}
          </span>
        </p>
        <div className="shop-item-actions">
          <span className="shop-price">{formatPrice(pack, 'BRL')}</span>
          {owned ? (
            <span className="shop-owned"><Icon name="check" /> {t('founder.youAre')}</span>
          ) : canBuy && pack.onSale ? (
            <button type="button" className="btn" onClick={onBuy}>{t('shop.buy', { price: formatPrice(pack, 'BRL') })}</button>
          ) : (
            <button type="button" className="btn" disabled>{pack.onSale ? t('shop.soon') : t('founder.notOnSale')}</button>
          )}
          {founders?.count > 0 && (
            <button type="button" className="btn btn-small" onClick={() => setShowCredits(!showCredits)} aria-expanded={showCredits}>
              {t('founder.seeCredits')}
            </button>
          )}
        </div>
        {showCredits && founders && <p className="founder-credits">{founders.names.join(' · ')}</p>}
      </div>
      <div className="founder-previews">
        {items.map(item => <div key={item.id} className="shop-preview"><CosmeticPreview item={item} /></div>)}
      </div>
    </section>
  )
}
