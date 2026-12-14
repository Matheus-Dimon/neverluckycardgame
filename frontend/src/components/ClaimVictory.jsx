import React, { useContext, useEffect, useState } from 'react'
import { GameContext } from '../context/GameContext'
import { useLanguage } from '../context/LanguageContext'

// A little more than MAX_INACTIVITY in the backend's GameService, which has the last word
const PATIENCE_MS = 125000

/**
 * Ranked matches only: wins against an opponent who has stopped playing.
 * waiting: whether the match depends on the opponent now.
 */
export default function ClaimVictory({ waiting }) {
  const { state, online } = useContext(GameContext)
  const { t } = useLanguage()
  const [late, setLate] = useState(false)
  const counting = waiting && state.ranked && !state.gameOver

  useEffect(() => {
    setLate(false)
    if (!counting) return
    const timer = setTimeout(() => setLate(true), PATIENCE_MS)
    return () => clearTimeout(timer)
  }, [counting, state.revision])

  if (!late || !counting) return null
  return (
    <div className="claim-victory panel" role="status">
      <span>{t('ranked.opponentGone', { name: state.opponentName })}</span>
      <button type="button" className="btn btn-small" disabled={online.sending} onClick={() => online.send({ type: 'CLAIM_VICTORY' })}>
        {t('ranked.claim')}
      </button>
    </div>
  )
}
