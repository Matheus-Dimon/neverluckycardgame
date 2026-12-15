import React, { useContext, useEffect, useState } from 'react'
import { GameContext } from '../context/GameContext'
import { useLanguage } from '../context/LanguageContext'
import ErrorNote from '../components/ErrorNote'
import Icon from '../components/icons'
import CosmeticPreview from '../components/CosmeticPreview'
import Checkout from '../components/Checkout'
import { pendingOrder } from '../utils/pendingOrder'
import { canSellHere } from '../native/platform'
import FounderPack from '../components/FounderPack'
import { shopAPI } from '../utils/api'
import { TYPE_ORDER, cosmetics, formatPrice, regionCurrency, useCosmetics } from '../utils/cosmetics'
import { heroOf } from '../utils/constants'
import '../styles/presets.css'
import '../styles/account.css'
import '../styles/cosmetics.css'

/**
 * The shop and the player's collection. Only looks: nothing here changes a match, and every item
 * is the exact one shown, never a random box. While the server says purchasesEnabled is false
 * every buy button says "coming soon" and does nothing; when it is true, buying is by Pix
 * (Checkout), and the item is the player's only when the server says the order is paid.
 */
export default function ShopPage() {
  const { dispatch } = useContext(GameContext)
  const { t, tr, language, serverMessage } = useLanguage()
  const { catalog, catalogLoaded, purchasesEnabled, owned, equipped } = useCosmetics()
  const [tab, setTab] = useState('shop')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(null)
  const [shop, setShop] = useState({ products: [], test: false })
  const [buying, setBuying] = useState(null)
  const [resumeOrderId, setResumeOrderId] = useState(null)

  useEffect(() => {
    cosmetics.loadCatalog().catch(err => setError(serverMessage(err)))
    cosmetics.loadMine().catch(err => setError(serverMessage(err)))
    shopAPI.products().then((loaded) => {
      setShop(loaded)
      // A Pix that was waiting when the game was left (for the bank's app) opens again by itself
      const pending = pendingOrder.get()
      const product = pending && loaded.products.find(p => p.id === pending.productId)
      if (product) {
        setResumeOrderId(pending.id)
        setBuying(product)
      } else if (pending) {
        pendingOrder.clear()
      }
    }).catch(() => {})
  }, [])

  const closeCheckout = () => {
    setBuying(null)
    setResumeOrderId(null)
  }

  const currency = regionCurrency(language)
  const ownedIds = new Set(owned.map(o => o.itemId))
  const inUse = new Set(Object.values(equipped))
  const shown = tab === 'shop' ? catalog : catalog.filter(item => ownedIds.has(item.id))
  // In the Android app buying is off unless its build allows it (see native/platform.js)
  const sellsHere = canSellHere()
  const canBuy = purchasesEnabled && shop.purchasesEnabled && sellsHere
  const founderPack = shop.products.find(p => p.kind === 'PACK')
  const productOf = (item) => shop.products.find(p => p.id === item.id)

  const wear = async (item, on) => {
    setBusy(item.id)
    setError('')
    try {
      if (on) await cosmetics.equip(item.id)
      else await cosmetics.unequip(item.slot)
    } catch (err) {
      setError(serverMessage(err))
    } finally {
      setBusy(null)
    }
  }

  const groups = TYPE_ORDER
    .map(type => [type, shown.filter(item => item.type === type)])
    .filter(([, items]) => items.length > 0)

  return (
    <div className="presets-page shop-page">
      <header className="account-header">
        <button type="button" className="btn btn-small" data-sfx="back" onClick={() => dispatch({ type: 'GO_TO_START_MENU' })}>
          {t('account.back')}
        </button>
        <h2><Icon name="coins" /> {t('shop.title')}</h2>
      </header>

      <div className="shop-tabs" role="tablist">
        {['shop', 'collection'].map(name => (
          <button key={name} type="button" role="tab" aria-selected={tab === name}
            className={`btn btn-small ${tab === name ? 'active' : ''}`} onClick={() => setTab(name)}>
            {t(`shop.tab.${name}`)}
          </button>
        ))}
      </div>

      <p className="shop-promise">{t('shop.promise')}</p>
      {!canBuy && tab === 'shop' && <p className="shop-soon-note">{t(sellsHere ? 'shop.soonNote' : 'shop.appNote')}</p>}
      {canBuy && shop.test && tab === 'shop' && <p className="shop-soon-note">{t('checkout.testMode')}</p>}

      {tab === 'shop' && founderPack && (
        <FounderPack pack={founderPack} canBuy={canBuy} owned={founderPack.items.every(id => ownedIds.has(id))}
          onBuy={() => setBuying(founderPack)} />
      )}

      <ErrorNote>{error}</ErrorNote>
      {!catalogLoaded && !error && <p className="shop-empty">{t('shop.loading')}</p>}
      {catalogLoaded && tab === 'collection' && groups.length === 0 && <p className="shop-empty">{t('shop.emptyCollection')}</p>}

      {groups.map(([type, items]) => (
        <section key={type} className="shop-group">
          <h3>{t(`shop.type.${type}`)}</h3>
          <div className="shop-grid">
            {items.map(item => {
              const has = ownedIds.has(item.id)
              const wearing = inUse.has(item.id)
              const hero = item.hero && heroOf(item.hero)
              return (
                <article key={item.id} className={`panel shop-item rarity-${item.rarity.toLowerCase()}`}>
                  <div className="shop-preview"><CosmeticPreview item={item} /></div>
                  <div className="shop-item-text">
                    <h4>{item.name[language] || item.name.pt}</h4>
                    <span className="shop-rarity">
                      {t(`shop.rarity.${item.rarity}`)}{hero ? ` · ${tr(hero.name)}` : ''}
                    </span>
                    <p>{item.description[language] || item.description.pt}</p>
                  </div>
                  <footer className="shop-item-actions">
                    {has ? (
                      <>
                        <span className="shop-owned"><Icon name="check" /> {wearing ? t('shop.wearing') : t('shop.owned')}</span>
                        <button type="button" className="btn btn-small" disabled={busy === item.id} onClick={() => wear(item, !wearing)}>
                          {wearing ? t('shop.unequip') : t('shop.equip')}
                        </button>
                      </>
                    ) : item.soldAlone ? (
                      <>
                        <span className="shop-price">{formatPrice(item, currency)}</span>
                        {canBuy && productOf(item) ? (
                          <button type="button" className="btn btn-small" onClick={() => setBuying(productOf(item))}>
                            {t('shop.buy', { price: formatPrice(item, 'BRL') })}
                          </button>
                        ) : (
                          <button type="button" className="btn btn-small" disabled title={t('shop.soonNote')}>
                            {t('shop.soon')}
                          </button>
                        )}
                      </>
                    ) : (
                      <span className="shop-origin">{t(`shop.origin.${item.origin}`)}</span>
                    )}
                  </footer>
                </article>
              )
            })}
          </div>
        </section>
      ))}

      {buying && (
        <Checkout product={buying} resumeOrderId={resumeOrderId} onClose={closeCheckout}
          onCollection={() => { closeCheckout(); setTab('collection') }} />
      )}
    </div>
  )
}
