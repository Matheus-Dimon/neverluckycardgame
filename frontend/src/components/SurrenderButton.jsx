import React, { useContext } from 'react'
import { GameContext } from '../context/GameContext'
import { useLanguage } from '../context/LanguageContext'
import { sfx } from '../utils/sfx'

/**
 * Asks before giving the match up, and gives it up when the player confirms. Shared by the
 * button and by Android's back button, so leaving a match always asks the same question.
 */
export function useSurrender() {
  const { state, dispatch, online } = useContext(GameContext)
  const { t } = useLanguage()
  return () => {
    if (!window.confirm(t(state.isMultiplayer ? 'online.confirmSurrender' : 'gameUI.confirmSurrender'))) return false
    sfx.play('surrender')
    const play = state.isMultiplayer ? online.send : dispatch
    play({ type: 'SURRENDER' })
    return true
  }
}

/** Gives the match up, in any mode and also while an online match is being set up. */
export default function SurrenderButton({ className, children }) {
  const { t } = useLanguage()
  const surrender = useSurrender()
  const label = t('gameUI.surrender')

  return (
    <button type="button" className={className} onClick={surrender} aria-label={label} title={label}>
      {children || label}
    </button>
  )
}
