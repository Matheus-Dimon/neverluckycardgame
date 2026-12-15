import React, { useEffect, useRef, useState } from 'react'
import { useLanguage } from '../context/LanguageContext'
import { adsProvider } from '../ads/provider'
import { BANNER_SIZE, DESKTOP_QUERY, bannerAllowed } from '../ads/adRules'
import { isNativeApp } from '../native/platform'
import { analytics } from '../utils/analytics'
import { monetization, useMonetization } from '../utils/monetization'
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
 * The only banner of the game: on the menu, the friends lobby or the profile (placement), on a
 * desktop browser, for the accounts the server put in the banner group. Fixed size, fixed place
 * beside the content (position: fixed, so nothing on the screen moves), no animation. Never shown
 * to a supporter or a pass holder, and there is no placement for a match, the tutorial or a result.
 * With the server's ADS_BANNER_PERCENT at 0 (the default) or no VITE_ADS_PROVIDER, it draws nothing.
 */
export default function AdBanner({ placement }) {
  const { t } = useLanguage()
  const { me } = useMonetization()
  const desktop = useDesktop()
  const shown = useRef(false)

  useEffect(() => { monetization.load() }, [])

  const allowed = bannerAllowed({ me, placement, provider: adsProvider, desktop, native: isNativeApp() })

  useEffect(() => {
    if (!allowed || shown.current) return
    shown.current = true
    analytics.track('ad_banner_shown', { placement, variant: 'banner' })
  }, [allowed])

  if (!allowed) return null
  const ad = adsProvider.banner(placement)
  if (!ad) return null

  const click = () => {
    analytics.track('ad_banner_clicked', { placement, variant: 'banner' })
    if (ad.href) window.open(ad.href, '_blank', 'noopener')
  }

  return (
    <aside className="ad-banner" style={{ width: BANNER_SIZE.width, height: BANNER_SIZE.height }} aria-label={t('ads.label')}>
      <span className="ad-banner-label">{t('ads.label')}</span>
      <button type="button" className="ad-banner-body" onClick={click}>
        <Icon name="scroll" />
        <strong>{t('ads.placeholder')}</strong>
        <small>{t('ads.placeholderHint')}</small>
      </button>
    </aside>
  )
}
