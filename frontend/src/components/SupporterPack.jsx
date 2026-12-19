import React, { useEffect, useState } from 'react'
import { useLanguage } from '../context/LanguageContext'
import { supporterAPI } from '../utils/api'
import { formatPrice, itemOf, useCosmetics } from '../utils/cosmetics'
import CosmeticPreview from './CosmeticPreview'
import Icon from './icons'
import FxRim from './FxRim.jsx'

/**
 * Supporting the game for 30 days: belonging first (keeping the dungeon open, the name in the
 * credits, the seal, a look each month), the quiet menus last. A single Pix payment that never
 * renews by itself. The server says who is a supporter and until when.
 * refresh: changes after a payment, to ask the server again.
 */
export default function SupporterPack({ product, canBuy, onBuy, refresh }) {
  const { t, language } = useLanguage()
  const { catalog } = useCosmetics()
  const [mine, setMine] = useState(null)
  const [credits, setCredits] = useState(null)
  const [showCredits, setShowCredits] = useState(false)

  useEffect(() => {
    supporterAPI.mine().then(setMine).catch(() => {})
    supporterAPI.credits().then(setCredits).catch(() => {})
  }, [refresh])

  const status = mine?.status
  const monthly = status?.monthlyItem && itemOf(catalog, status.monthlyItem)
  const seal = itemOf(catalog, 'badge_apoiador')
  const date = (iso) => new Date(iso).toLocaleDateString(language === 'pt' ? 'pt-BR' : 'en-US')
  const price = formatPrice(product, 'BRL')

  return (
    <section className="panel founder-pack supporter-pack">
      <FxRim />
      <div className="founder-text">
        <h3><Icon name="candle" /> {t('supporter.title')}</h3>
        <p>{t('supporter.text')}</p>
        <ul>
          <li>{t('supporter.perks.monthly')}</li>
          <li>{t('supporter.perks.seal')}</li>
          <li>{t('supporter.perks.credits')}</li>
          <li>{t('supporter.perks.quiet')}</li>
        </ul>
        {monthly && <p className="founder-facts">{t('supporter.monthlyNow', { name: monthly.name[language] || monthly.name.pt })}</p>}
        <p className="founder-facts">{t('supporter.price', { price })}</p>
        {status?.active && <p className="shop-owned"><Icon name="check" /> {t('supporter.active', { date: date(status.endsAt) })}</p>}
        {status?.since && <p className="founder-facts">{t('supporter.since', { date: date(status.since) })}</p>}
        {status?.since && <p className="founder-facts">{t('supporter.expiredKeep')}</p>}
        <div className="shop-item-actions">
          {canBuy && status?.canRenew !== false ? (
            <button type="button" className="btn" onClick={onBuy}>
              {t(status?.active ? 'supporter.renew' : 'supporter.buy', { price })}
            </button>
          ) : status?.active ? (
            <span className="founder-facts">{t('supporter.maxAhead')}</span>
          ) : (
            <button type="button" className="btn" disabled>{t('shop.soon')}</button>
          )}
          {credits?.count > 0 && (
            <button type="button" className="btn btn-small" onClick={() => setShowCredits(!showCredits)} aria-expanded={showCredits}>
              {t('supporter.credits')} · {t('supporter.count', { count: credits.count })}
            </button>
          )}
        </div>
        {showCredits && credits && <p className="founder-credits">{credits.names.join(' · ')}</p>}
      </div>
      <div className="founder-previews supporter-previews">
        {[seal, monthly].filter(Boolean).map(item => (
          <div key={item.id} className="shop-preview"><CosmeticPreview item={item} /></div>
        ))}
      </div>
    </section>
  )
}
