import React, { useEffect, useRef, useState, useSyncExternalStore } from 'react'
import { useLanguage } from '../context/LanguageContext'
import { adsProvider } from '../ads/provider'
import { BANNER_SIZE, DESKTOP_QUERY, bannerAllowed } from '../ads/adRules'
import { adConsent } from '../ads/consent'
import { isInstalled } from '../native/platform'
import { analytics } from '../utils/analytics'
import { monetization, useMonetization } from '../utils/monetization'
import AdSenseSlot from './AdSenseSlot'
import Icon from './icons'

const useDesktop = () => {
  const query = typeof window !== 'undefined' ? window.matchMedia?.(DESKTOP_QUERY) : null
  const [desktop, setDesktop] = useState(!!query?.matches)
  useEffect(() => {
    if (!query) return undefined
    const change = () => setDesktop(query.matches)
    query.addEventListener?.('change', change)
    return () => query.removeEventListener?.('change', change)
  }, [])
  return desktop
}

/**
 * The only banner of the game: on the menu, the friends lobby, the profile, the shop or the
 * collection (placement), on a desktop browser, for the accounts the server put in the banner group. Fixed size, fixed place
 * beside the content (position: fixed, so nothing on the screen moves), no animation. Never shown
 * to a supporter or a pass holder, and there is no placement for a match, the tutorial or a result.
 * A real network draws only after the person answered about ads (ads/consent.js): until then the same
 * space, already at its size, holds the question, and nothing is loaded from outside.
 * With the server's ADS_BANNER_PERCENT at 0 (the default) or no VITE_ADS_PROVIDER, it draws nothing.
 */
export default function AdBanner({ placement }) {
  const { t } = useLanguage()
  const { me } = useMonetization()
  const desktop = useDesktop()
  const shown = useRef(false)
  const consent = useSyncExternalStore(adConsent.subscribe, adConsent.get)

  useEffect(() => { monetization.load() }, [])

  const allowed = bannerAllowed({ me, placement, provider: adsProvider, desktop, native: isInstalled() })
  const asking = allowed && adsProvider.needsConsent && !consent

  useEffect(() => {
    if (!allowed || asking || shown.current) return
    shown.current = true
    analytics.track('ad_banner_shown', { placement, variant: 'banner' })
  }, [allowed, asking])

  if (!allowed) return null
  const click = () => analytics.track('ad_banner_clicked', { placement, variant: 'banner' })

  return (
    <aside className="ad-banner" style={{ width: BANNER_SIZE.width }} aria-label={t('ads.label')}>
      <span className="ad-banner-label">{t('ads.label')}</span>
      <div className="ad-banner-slot" style={{ height: BANNER_SIZE.height }}>
        {asking ? (
          <div className="ad-banner-body ad-banner-ask">
            <strong>{t('ads.askTitle')}</strong>
            <small>{t('ads.ask')}</small>
            <button type="button" className="btn btn-small" onClick={() => adConsent.set('personalized')}>{t('ads.personalized')}</button>
            <button type="button" className="btn btn-small" onClick={() => adConsent.set('common')}>{t('ads.common')}</button>
            <a href="/privacy" target="_blank" rel="noopener">{t('legal.privacy')}</a>
          </div>
        ) : adsProvider.name === 'adsense' ? (
          <AdSenseSlot key={placement} provider={adsProvider} personalized={consent === 'personalized'} size={BANNER_SIZE} />
        ) : (
          <button type="button" className="ad-banner-body" onClick={click}>
            <Icon name="scroll" />
            <strong>{t('ads.placeholder')}</strong>
            <small>{t('ads.placeholderHint')}</small>
          </button>
        )}
      </div>
    </aside>
  )
}
