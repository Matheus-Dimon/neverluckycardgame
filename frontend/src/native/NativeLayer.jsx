import React, { useEffect, useRef, useState } from 'react'
import { useLanguage } from '../context/LanguageContext'
import { isNativeApp } from './platform'
import { installBackButton, onExitHint } from './backButton'
import '../styles/native.css'

/** Tracks whether the device has a network: the Network plugin in the app, the browser's own events on the site. */
function useOnline() {
  const [online, setOnline] = useState(() => (typeof navigator === 'undefined' ? true : navigator.onLine !== false))
  useEffect(() => {
    const up = () => setOnline(true)
    const down = () => setOnline(false)
    window.addEventListener('online', up)
    window.addEventListener('offline', down)
    let handle = null
    let gone = false
    if (isNativeApp()) {
      import('@capacitor/network').then(async ({ Network }) => {
        const status = await Network.getStatus()
        if (!gone) setOnline(status.connected)
        const listener = await Network.addListener('networkStatusChange', s => setOnline(s.connected))
        if (gone) listener.remove()
        else handle = listener
      }).catch(() => {})
    }
    return () => {
      gone = true
      window.removeEventListener('online', up)
      window.removeEventListener('offline', down)
      if (handle) handle.remove()
    }
  }, [])
  return online
}

/**
 * What sits above every screen: the notice when the connection drops (and when it comes back)
 * and, in the app, the "press back again to leave" hint. Never covers the board's controls.
 */
export default function NativeLayer() {
  const { t } = useLanguage()
  const online = useOnline()
  const [back, setBack] = useState(false)
  const [exitHint, setExitHint] = useState(false)
  const wasOffline = useRef(false)

  useEffect(() => { installBackButton() }, [])
  useEffect(() => onExitHint(setExitHint), [])

  // "Connection is back" only after a drop, and only for a moment
  useEffect(() => {
    if (!online) { wasOffline.current = true; setBack(false); return undefined }
    if (!wasOffline.current) return undefined
    wasOffline.current = false
    setBack(true)
    const timer = setTimeout(() => setBack(false), 2500)
    return () => clearTimeout(timer)
  }, [online])

  return (
    <>
      {!online && (
        <div className="connection-banner panel offline" role="alert">
          <strong>{t('native.offlineTitle')}</strong>
          <span>{t('native.offlineText')}</span>
        </div>
      )}
      {online && back && (
        <div className="connection-banner panel online" role="status">{t('native.onlineAgain')}</div>
      )}
      {exitHint && <div className="exit-hint panel" role="status">{t('native.exitHint')}</div>}
    </>
  )
}
