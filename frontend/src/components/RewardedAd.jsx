import React, { useEffect, useState } from 'react'
import { useLanguage } from '../context/LanguageContext'
import { BACK_PRIORITY, useBackHandler } from '../native/backButton'
import Icon from './icons'

/**
 * The optional ad before trying a skin, outside any match. With the internal placeholder it is a
 * countdown drawn by the game; a real provider would show its own ad here. onDone gets
 * 'completed' only when it reached its end; closing earlier is 'closed', which gives nothing and
 * takes nothing away. The server checks again that enough time passed before lending the skin.
 */
export default function RewardedAd({ provider, onDone }) {
  const { t } = useLanguage()
  const [left, setLeft] = useState(provider?.rewardedSeconds ?? 0)

  useBackHandler(() => { onDone('closed'); return true }, BACK_PRIORITY.DIALOG)

  useEffect(() => {
    if (!provider) { onDone('failed'); return undefined }
    const tick = setInterval(() => setLeft(s => Math.max(0, s - 1)), 1000)
    return () => clearInterval(tick)
  }, [])

  return (
    <div className="checkout-backdrop" role="dialog" aria-modal="true" aria-labelledby="rewarded-title">
      <div className="panel checkout rewarded-ad">
        <header className="checkout-header">
          <h3 id="rewarded-title"><Icon name="eye" /> {t('ads.watching')}</h3>
          <button type="button" className="btn btn-small" data-sfx="back" onClick={() => onDone('closed')}>{t('ads.close')}</button>
        </header>
        <div className="rewarded-screen" aria-live="polite">
          <Icon name="scroll" />
          <strong>{t('ads.placeholder')}</strong>
          <span className="rewarded-count">{left > 0 ? t('ads.secondsLeft', { seconds: left }) : <Icon name="check" />}</span>
        </div>
        <p className="checkout-note">{t('ads.watchingHint')}</p>
        <button type="button" className="btn" disabled={left > 0} onClick={() => onDone('completed')}>{t('ads.done')}</button>
      </div>
    </div>
  )
}
