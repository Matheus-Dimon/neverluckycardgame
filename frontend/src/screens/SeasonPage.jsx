import React, { useContext, useEffect, useState } from 'react'
import { GameContext } from '../context/GameContext'
import { useLanguage } from '../context/LanguageContext'
import ErrorNote from '../components/ErrorNote'
import Icon from '../components/icons'
import ItemName from '../components/ItemName'
import CosmeticPreview from '../components/CosmeticPreview'
import Checkout from '../components/Checkout'
import { seasonAPI, shopAPI } from '../utils/api'
import { sfx } from '../utils/sfx'
import { cosmetics, formatPrice, itemOf, useCosmetics } from '../utils/cosmetics'
import { canSellHere } from '../native/platform'
import '../styles/presets.css'
import '../styles/account.css'
import '../styles/cosmetics.css'

/**
 * The season pass: a free track for everyone and a paid track, both only looks. Xp comes from
 * playing any mode (the server counts it and caps it per day); rewards arrive by themselves as
 * levels are reached, and buying the pass mid-season gives at once every paid reward already
 * reached. Nothing here touches a match, and nothing makes ranked faster.
 */
export default function SeasonPage() {
  const { dispatch } = useContext(GameContext)
  const { t, language, serverMessage } = useLanguage()
  const { catalog, purchasesEnabled } = useCosmetics()
  const [season, setSeason] = useState(null)
  const [shop, setShop] = useState({ products: [] })
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const [buying, setBuying] = useState(null)

  const load = () => seasonAPI.view().then(setSeason).catch(err => setError(serverMessage(err)))

  useEffect(() => {
    load()
    sfx.load('reward')
    cosmetics.loadCatalog().catch(() => {})
    shopAPI.products().then(setShop).catch(() => {})
  }, [])

  const claim = async () => {
    setBusy(true)
    setError('')
    try {
      setSeason(await seasonAPI.claim())
      sfx.play('reward')
      await cosmetics.loadMine()
    } catch (err) {
      setError(serverMessage(err))
    } finally {
      setBusy(false)
    }
  }

  const date = (iso) => new Date(iso).toLocaleDateString(language === 'pt' ? 'pt-BR' : 'en-US')
  const pass = shop.products.find(p => p.kind === 'PASS' && p.id === season?.passProduct)
  const sellsHere = canSellHere()
  const canBuy = !!pass && pass.onSale && purchasesEnabled && shop.purchasesEnabled && sellsHere

  const back = (
    <header className="account-header">
      <button type="button" className="btn btn-small" data-sfx="back" onClick={() => dispatch({ type: 'GO_TO_START_MENU' })}>
        {t('account.back')}
      </button>
      <h2><Icon name="flag" /> {t('season.title')}</h2>
    </header>
  )

  if (!season) {
    return <div className="presets-page season-page">{back}<ErrorNote>{error}</ErrorNote></div>
  }
  if (!season.enabled) {
    return <div className="presets-page season-page">{back}<p className="shop-empty">{t('season.off')}</p></div>
  }

  const name = language === 'pt' ? season.namePt : season.nameEn
  const maxed = season.level >= season.levels
  const intoLevel = season.xp - season.level * season.xpPerLevel
  const daysLeft = Math.max(0, Math.ceil((Date.parse(season.end) - Date.now()) / 86_400_000))
  const levels = [...new Set(season.rewards.map(r => r.level))].sort((a, b) => a - b)
  const rewardAt = (level, track) => season.rewards.find(r => r.level === level && r.track === track)
  const pending = season.rewards.some(r => r.reached && !r.claimed && (r.track === 'FREE' || season.premium))

  const cell = (level, track) => {
    const reward = rewardAt(level, track)
    if (!reward) return <div key={track} className="season-cell season-cell--empty" />
    const item = itemOf(catalog, reward.itemId)
    const locked = track === 'PREMIUM' && !season.premium
    const state = reward.claimed ? 'claimed' : reward.reached && !locked ? 'reached' : 'locked'
    return (
      <div key={track} className={`season-cell season-cell--${state}`}>
        <div className="season-preview">{item && <CosmeticPreview item={item} />}</div>
        <span className="season-item-name">{item ? <ItemName item={item} /> : reward.itemId}</span>
        <span className="season-state">
          {state === 'claimed' && <><Icon name="check" /> {t('season.claimed')}</>}
          {state === 'reached' && t('season.reached')}
          {state === 'locked' && (locked && reward.reached
            ? <><Icon name="lock" /> {t('season.premiumLocked')}</>
            : t('season.locked', { level }))}
        </span>
      </div>
    )
  }

  return (
    <div className="presets-page season-page">
      {back}

      <section className="panel season-head">
        <div>
          <h3>{name}</h3>
          <p className="founder-facts">
            <span>{t('season.dates', { start: date(season.start), end: date(season.end) })}</span>
            {season.running && <span>{t('season.endsIn', { days: daysLeft })}</span>}
          </p>
          {season.ended && <p className="shop-soon-note">{t('season.ended')}</p>}
        </div>
        <div className="season-progress">
          <strong>{t('season.level', { level: season.level, levels: season.levels })}</strong>
          <div className="season-bar" role="progressbar" aria-valuemin={0} aria-valuemax={season.xpPerLevel}
            aria-valuenow={maxed ? season.xpPerLevel : intoLevel}>
            <span style={{ width: `${maxed ? 100 : (intoLevel / season.xpPerLevel) * 100}%` }} />
          </div>
          <small>{maxed ? t('season.maxed') : t('season.xp', { xp: intoLevel, next: season.xpPerLevel })}</small>
          <small>{t('season.today', { xp: season.xpToday, cap: season.dailyXp })}</small>
        </div>
      </section>

      <p className="shop-promise">{t('season.promise')} {t('season.howXp')}</p>

      <section className="panel season-buy">
        {season.premium ? (
          <p className="shop-owned"><Icon name="check" /> {t('season.bought')}</p>
        ) : (
          <>
            <p>{t('season.retro')}</p>
            {canBuy ? (
              <button type="button" className="btn" onClick={() => setBuying(pass)}>
                {t('season.buy', { price: formatPrice(pass) })}
              </button>
            ) : (
              <button type="button" className="btn" disabled title={sellsHere ? t('shop.soonNote') : t('season.notSoldHere')}>
                {season.ended ? t('founder.notOnSale') : t('shop.soon')}
              </button>
            )}
            {!sellsHere && <small className="shop-soon-note">{t('season.notSoldHere')}</small>}
          </>
        )}
        {pending && (
          <button type="button" className="btn btn-small" disabled={busy} onClick={claim} title={t('season.claimHint')}>
            {t('season.claim')}
          </button>
        )}
      </section>

      <ErrorNote>{error}</ErrorNote>

      <div className="season-track" role="table" aria-label={t('season.title')}>
        <div className="season-row season-row--labels" role="row">
          <span className="season-level" />
          <span className="season-track-name">{t('season.free')}</span>
          <span className="season-track-name">{t('season.premium')}</span>
        </div>
        {levels.map(level => (
          <div key={level} role="row" className={`season-row ${level <= season.level ? 'season-row--reached' : ''}`}>
            <span className="season-level">{level}</span>
            {cell(level, 'FREE')}
            {cell(level, 'PREMIUM')}
          </div>
        ))}
      </div>

      {buying && (
        <Checkout product={buying} onClose={() => setBuying(null)}
          onPaid={load}
          onCollection={() => { setBuying(null); dispatch({ type: 'GO_TO_SHOP' }) }} />
      )}
    </div>
  )
}
