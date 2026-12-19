import React, { useEffect, useState } from 'react'
import { useLanguage } from '../context/LanguageContext'
import { hologramSettings } from '../holograms/index.js'

/**
 * When the game itself had to turn the holograms off (no WebGL, the browser taking the context away
 * again and again): a quiet line saying so, with a way to turn them back on. Never when the player
 * turned them off.
 */
export default function HoloNotice() {
  const { t } = useLanguage()
  const [, redraw] = useState(0)
  const [hidden, setHidden] = useState(null) // the reason already dismissed
  useEffect(() => hologramSettings.subscribe(() => redraw(n => n + 1)), [])
  const reason = hologramSettings.autoOff
  if (!reason || hidden === reason) return null
  return (
    <div className="holo-notice" role="status">
      <span>{t('gameUI.hologramsAutoOff')}</span>
      <button type="button" className="btn btn-small" onClick={() => hologramSettings.set(true)}>{t('gameUI.hologramsRetry')}</button>
      <button type="button" className="btn btn-small" aria-label={t('gameUI.close') || 'x'} onClick={() => setHidden(reason)}>×</button>
    </div>
  )
}
