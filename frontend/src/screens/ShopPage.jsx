import React, { useContext, useEffect, useRef, useState } from 'react'
import { GameContext } from '../context/GameContext'
import { useLanguage } from '../context/LanguageContext'
import ErrorNote from '../components/ErrorNote'
import Icon from '../components/icons'
import CosmeticPreview from '../components/CosmeticPreview'
import { RarityFX } from '../components/CosmeticFX'
import SkinPeek from '../components/SkinPeek'
import AdBanner from '../components/AdBanner'
import Checkout from '../components/Checkout'
import { pendingOrder } from '../utils/pendingOrder'
import { canSellHere } from '../native/platform'
import FounderPack from '../components/FounderPack'
import ItemName from '../components/ItemName'
import SetCard from '../components/SetCard'
import NicknameBox from '../components/NicknameBox'
import SupporterPack from '../components/SupporterPack'
import RewardedAd from '../components/RewardedAd'
import { monetizationAPI, shopAPI } from '../utils/api'
import { monetization, useMonetization } from '../utils/monetization'
import { adsProvider } from '../ads/provider'
import { trialOffer } from '../ads/adRules'
import { analytics } from '../utils/analytics'
import { sfx } from '../utils/sfx'
import { TYPE_ORDER, cosmetics, formatPrice, useCosmetics } from '../utils/cosmetics'
import { heroOf } from '../utils/constants'
import { HoloSpot } from '../holograms/index.js'
import '../styles/presets.css'
import '../styles/account.css'
import '../styles/cosmetics.css'
import FxRim from '../components/FxRim.jsx'

/**
 * The shop and the player's collection. Only looks: nothing here changes a match, and every item
 * is the exact one shown, never a random box. While the server says purchasesEnabled is false
 * every buy button says "coming soon" and does nothing; when it is true, buying is by Pix
 * (Checkout), and the item is the player's only when the server says the order is paid.
 */
export default function ShopPage({ onRenamed }) {
  const { dispatch } = useContext(GameContext)
  const { t, tr, language, serverMessage } = useLanguage()
  const { catalog, catalogLoaded, purchasesEnabled, owned, equipped, trials } = useCosmetics()
  const { me } = useMonetization()
  const [tab, setTab] = useState('shop')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(null)
  const [shop, setShop] = useState({ products: [], test: false })
  const [buying, setBuying] = useState(null)
  const [resumeOrderId, setResumeOrderId] = useState(null)
  const [notice, setNotice] = useState('')
  const [watching, setWatching] = useState(null)
  const [paidCount, setPaidCount] = useState(0)
  // The hero look or weapon shown as it is in a match, beside the item the pointer is over
  const [peek, setPeek] = useState(null)
  const [holoFrame, setHoloFrame] = useState(null) // the frame under the pointer: one hologram at a time
  const peekTimer = useRef(null)

  useEffect(() => {
    sfx.load('reward')
    cosmetics.loadCatalog().catch(err => setError(serverMessage(err)))
    cosmetics.loadMine().catch(err => setError(serverMessage(err)))
    monetization.load()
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

  // A short wait, so crossing the grid does not open a preview at every item
  const openPeek = (item, anchor) => {
    clearTimeout(peekTimer.current)
    peekTimer.current = setTimeout(() => setPeek({ item, anchor }), 140)
  }
  const closePeek = () => {
    clearTimeout(peekTimer.current)
    setPeek(null)
  }
  // Where there is no pointer to rest on the item, a tap on the picture opens and closes it
  const tapPeek = (item, anchor) => {
    if (window.matchMedia?.('(hover: hover)').matches) return
    setPeek(open => (open?.item.id === item.id ? null : { item, anchor }))
  }
  useEffect(() => {
    if (!peek) return
    // Only when the item leaves its place: cards above that are laid out late make the browser correct
    // the scroll with the item still under the pointer, and the holograms use the event to draw again
    const { top } = peek.anchor.getBoundingClientRect()
    const onScroll = () => { if (Math.abs(peek.anchor.getBoundingClientRect().top - top) > 8) closePeek() }
    window.addEventListener('scroll', onScroll, true)
    return () => window.removeEventListener('scroll', onScroll, true)
  }, [peek])
  useEffect(() => () => clearTimeout(peekTimer.current), [])

  // Only what is on screen moves: the items out of view stop every animation (see .fx-idle in
  // cosmetics.css). Classes set on the elements themselves, so scrolling never re-renders the grid.
  const page = useRef(null)
  useEffect(() => {
    const root = page.current
    if (!root || typeof IntersectionObserver === 'undefined') return
    const seen = new IntersectionObserver(entries => {
      for (const { target, isIntersecting } of entries) target.classList.toggle('fx-idle', !isIntersecting)
    }, { rootMargin: '120px 0px' })
    const watch = () => root.querySelectorAll('.shop-item, .founder-pack, .supporter-pack').forEach(el => {
      if (el.dataset.watched) return
      el.dataset.watched = '1'
      el.classList.add('fx-idle')
      seen.observe(el)
    })
    watch()
    // Tabs and the catalog arriving add items: they are watched as they come
    const added = new MutationObserver(watch)
    added.observe(root, { childList: true, subtree: true })
    return () => { seen.disconnect(); added.disconnect() }
  }, [])

  const closeCheckout = () => {
    setBuying(null)
    setResumeOrderId(null)
  }

  const ownedIds = new Set([...owned.map(o => o.itemId), ...catalog.filter(item => item.origin === 'FREE').map(item => item.id)])
  const trialOf = (id) => trials.find(trial => trial.itemId === id && Date.parse(trial.expiresAt) > Date.now())
  const inUse = new Set(Object.values(equipped))
  // The season's items are shown only while a season runs (or once they are yours)
  const visible = (item) => item.origin !== 'PASS' || ownedIds.has(item.id) || me?.seasonRunning
  const shown = tab === 'shop' ? catalog.filter(visible) : catalog.filter(item => ownedIds.has(item.id) || trialOf(item.id))
  // In the Android app buying is off unless its build allows it (see native/platform.js)
  const sellsHere = canSellHere()
  const canBuy = purchasesEnabled && shop.purchasesEnabled && sellsHere
  const founderPack = shop.products.find(p => p.kind === 'PACK')
  const supporterProduct = shop.products.find(p => p.kind === 'SUPPORTER')
  const sets = catalogLoaded ? shop.products.filter(p => p.kind === 'SET') : []
  const nicknameProduct = shop.products.find(p => p.kind === 'NICKNAME')
  const time = (iso) => new Date(iso).toLocaleString(language === 'pt' ? 'pt-BR' : 'en-US', { weekday: 'short', hour: '2-digit', minute: '2-digit' })

  // Trying a skin for a day: an optional ad (none for supporters), and the server lends it
  const finishTrial = async (token, viaAd) => {
    await monetizationAPI.completeTrial(token)
    if (viaAd) analytics.track('rewarded_ad_completed', { placement: 'shop' })
    await cosmetics.loadMine()
    await monetization.load()
    setNotice(t('trial.granted'))
    sfx.play('reward')
  }

  const tryItem = async (item) => {
    setBusy(item.id)
    setError('')
    setNotice('')
    try {
      const started = await monetizationAPI.startTrial(item.id)
      if (started.needsAd) setWatching({ token: started.token, itemId: item.id })
      else await finishTrial(started.token, false)
    } catch (err) {
      setError(serverMessage(err))
    } finally {
      setBusy(null)
    }
  }

  const adDone = async (result) => {
    const { token } = watching
    setWatching(null)
    try {
      if (result === 'completed') {
        await finishTrial(token, true)
      } else {
        await monetizationAPI.abandonTrial(token).catch(() => {})
        setNotice(t(result === 'failed' ? 'trial.failed' : 'trial.closed'))
        await monetization.load()
      }
    } catch (err) {
      setError(serverMessage(err))
    }
  }
  const productOf = (item) => shop.products.find(p => p.id === item.id)

  // The three pieces of a set at once
  const wearSet = async (set) => {
    setBusy(set.id)
    setError('')
    try {
      for (const id of set.items) if (!inUse.has(id)) await cosmetics.equip(id)
      sfx.play('equip')
    } catch (err) {
      setError(serverMessage(err))
    } finally {
      setBusy(null)
    }
  }

  const wear = async (item, on) => {
    setBusy(item.id)
    setError('')
    try {
      if (on) await cosmetics.equip(item.id)
      else await cosmetics.unequip(item.slot)
      sfx.play(on ? 'equip' : 'deselect')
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
    <div ref={page} className="presets-page shop-page">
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

      <AdBanner placement={tab} />
      <p className="shop-promise">{t('shop.promise')}</p>
      {!canBuy && tab === 'shop' && <p className="shop-soon-note">{t(sellsHere ? 'shop.soonNote' : 'shop.appNote')}</p>}
      {canBuy && shop.test && tab === 'shop' && <p className="shop-soon-note">{t('checkout.testMode')}</p>}

      {tab === 'shop' && founderPack && (
        <FounderPack pack={founderPack} canBuy={canBuy} owned={founderPack.items.every(id => ownedIds.has(id))}
          onBuy={() => setBuying(founderPack)} />
      )}

      {tab === 'shop' && supporterProduct && (
        <SupporterPack product={supporterProduct} canBuy={canBuy} refresh={paidCount}
          onBuy={() => setBuying(supporterProduct)} />
      )}

      {tab === 'shop' && (
        <NicknameBox product={nicknameProduct} canBuy={canBuy} refresh={paidCount} onRenamed={onRenamed}
          onBuy={() => setBuying(nicknameProduct)} />
      )}

      <ErrorNote>{error}</ErrorNote>
      {notice && <p className="shop-notice" role="status">{notice}</p>}
      {!catalogLoaded && !error && <p className="shop-empty">{t('shop.loading')}</p>}
      {catalogLoaded && tab === 'collection' && groups.length === 0 && <p className="shop-empty">{t('shop.emptyCollection')}</p>}

      {tab === 'shop' && sets.length > 0 && (
        <section className="shop-group">
          <h3>{t('sets.title')}</h3>
          <p className="shop-promise">{t('sets.text')}</p>
          <div className="shop-grid set-grid">
            {sets.map(set => (
              <SetCard key={set.id} set={set} canBuy={canBuy} ownedIds={ownedIds} inUse={inUse} busy={busy === set.id}
                onBuy={() => setBuying(set)} onWear={() => wearSet(set)} />
            ))}
          </div>
        </section>
      )}

      {groups.map(([type, items]) => (
        <section key={type} className="shop-group">
          <h3>{t(`shop.type.${type}`)}</h3>
          <div className="shop-grid">
            {items.map(item => {
              const trial = !ownedIds.has(item.id) && trialOf(item.id)
              const has = ownedIds.has(item.id) || !!trial
              const wearing = inUse.has(item.id)
              const offer = !has && tab === 'shop' && trialOffer({ me, itemId: item.id, owned: false, provider: adsProvider })
              const hero = item.hero && heroOf(item.hero)
              const weapon = item.type === 'HERO_WEAPON'
              const peeks = (item.type === 'HERO_SKIN' || weapon) && !!hero
              const frame = item.type === 'CARD_FRAME'
              const emote = item.type === 'EMOTE' // used in the match, never worn
              const slots = item.type === 'DECK_SLOTS' // more places for decks: only had
              const holo = frame || emote
              return (
                <article key={item.id} className={`panel shop-item rarity-${item.rarity.toLowerCase()} ${peeks ? 'has-peek' : ''}`}
                  onMouseEnter={peeks ? (e) => openPeek(item, e.currentTarget) : holo ? () => setHoloFrame(item.id) : undefined}
                  onMouseLeave={peeks ? closePeek : holo ? () => setHoloFrame(id => (id === item.id ? null : id)) : undefined}>
                  <FxRim />
                  <div className="shop-preview"
                    onClick={peeks ? (e) => tapPeek(item, e.currentTarget.closest('.shop-item')) : undefined}>
                    <RarityFX rarity={item.rarity} />
                    <CosmeticPreview item={item} live={emote && holoFrame === item.id} />
                    {frame && holoFrame === item.id && <HoloSpot cardId="p1_010" frame={item.id} z={120} />}
                  </div>
                  <div className="shop-item-text">
                    <h4><ItemName item={item} /></h4>
                    <span className="shop-rarity">
                      {t(`shop.rarity.${item.rarity}`)}{hero ? ` · ${tr(hero.name)}` : ''}
                    </span>
                    <p>{item.description[language] || item.description.pt}</p>
                  </div>
                  <footer className="shop-item-actions">
                    {has ? (
                      <>
                        <span className="shop-owned">
                          <Icon name={trial ? 'hourglass' : 'check'} />{' '}
                          {trial ? t('trial.until', { time: time(trial.expiresAt) }) : wearing ? t('shop.wearing') : t(item.origin === 'FREE' ? 'shop.free' : 'shop.owned')}
                        </span>
                        {slots ? <small>{t('shop.slotsUse')}</small> : emote ? <small>{t('shop.emoteUse')}</small> : (
                          <button type="button" className="btn btn-small" disabled={busy === item.id} onClick={() => wear(item, !wearing)}>
                            {wearing ? t('shop.unequip') : t('shop.equip')}
                          </button>
                        )}
                      </>
                    ) : item.soldAlone ? (
                      <>
                        <span className="shop-price">{formatPrice(item)}</span>
                        {canBuy && productOf(item) ? (
                          <button type="button" className="btn btn-small" onClick={() => setBuying(productOf(item))}>
                            {t('shop.buy', { price: formatPrice(item) })}
                          </button>
                        ) : (
                          <button type="button" className="btn btn-small" disabled title={t('shop.soonNote')}>
                            {t('shop.soon')}
                          </button>
                        )}
                      </>
                    ) : weapon && item.origin === 'SHOP' && !item.priceBrlCents ? (
                      // Drawn and ready, but the owner has not priced it: nothing to buy yet
                      <span className="shop-origin">{t('shop.priceUnset')}</span>
                    ) : (
                      <span className="shop-origin">{t(`shop.origin.${item.origin}`)}</span>
                    )}
                  </footer>
                  {offer && (
                    <div className="shop-trial">
                      <button type="button" className="btn btn-small" disabled={busy === item.id || offer.left < 1}
                        onClick={() => tryItem(item)}>
                        <Icon name={offer.needsAd ? 'eye' : 'hourglass'} /> {offer.left < 1 ? t('trial.none') : t(offer.needsAd ? 'trial.tryAd' : 'trial.try')}
                      </button>
                      {offer.left > 0 && <small>{t('trial.left', { left: offer.left, cap: offer.cap })}</small>}
                    </div>
                  )}
                </article>
              )
            })}
          </div>
        </section>
      ))}

      {peek && !buying && !watching && <SkinPeek key={peek.item.id} item={peek.item} anchor={peek.anchor} />}

      {watching && <RewardedAd provider={adsProvider} onDone={adDone} />}

      {buying && (
        <Checkout product={buying} resumeOrderId={resumeOrderId} onClose={closeCheckout}
          onPaid={() => setPaidCount(n => n + 1)}
          onCollection={() => { closeCheckout(); setTab('collection') }} />
      )}
    </div>
  )
}
