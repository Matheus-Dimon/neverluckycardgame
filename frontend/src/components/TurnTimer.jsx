import React, { useEffect, useState } from 'react'
import { useLanguage } from '../context/LanguageContext'

/**
 * The time left in the turn of an online match. The server passes the turn when it runs out;
 * this only shows it. endsAt is already on this device's clock (see multiplayerView).
 */
export default function TurnTimer({ endsAt, total = 40, mine }) {
  const { t } = useLanguage()
  const [now, setNow] = useState(() => Date.now())

  useEffect(() => {
    if (!endsAt) return
    setNow(Date.now())
    const timer = setInterval(() => setNow(Date.now()), 250)
    return () => clearInterval(timer)
  }, [endsAt])

  if (!endsAt) return null
  const left = Math.max(0, Math.ceil((endsAt - now) / 1000))
  const share = Math.min(1, left / total)
  const urgent = mine && left <= 10

  return (
    <div className={`turn-timer${mine ? ' is-mine' : ''}${urgent ? ' is-urgent' : ''}`}
      role="timer" aria-label={t('online.turnTime', { seconds: left })}>
      <div className="turn-timer-bar"><span style={{ width: `${share * 100}%` }} /></div>
      <strong>{left}s</strong>
    </div>
  )
}
