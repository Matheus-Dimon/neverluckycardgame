import React, { useSyncExternalStore } from 'react'
import { useLanguage } from '../context/LanguageContext'
import { adsProvider } from '../ads/provider'
import { adConsent } from '../ads/consent'

/** What was answered about ads, and a way to be asked again. Nothing while real ads are off. */
export default function AdChoice() {
  const { t } = useLanguage()
  const choice = useSyncExternalStore(adConsent.subscribe, adConsent.get)
  if (!adsProvider?.needsConsent || !choice) return null
  return (
    <p className="legal-links">
      {t(`ads.chosen.${choice}`)}{' '}
      <button type="button" className="btn btn-small" onClick={() => { adConsent.set(null); window.location.reload() }}>
        {t('ads.change')}
      </button>
    </p>
  )
}
