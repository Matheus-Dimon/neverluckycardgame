import React, { useContext } from 'react'
import { GameContext } from '../context/GameContext'
import { useLanguage } from '../context/LanguageContext'

/** Gives the match up, in any mode and also while an online match is being set up. */
export default function SurrenderButton({ className, children }) {
  const { state, dispatch, online } = useContext(GameContext)
  const { t } = useLanguage()
  const label = t('gameUI.surrender')

  const surrender = () => {
    if (!window.confirm(t(state.isMultiplayer ? 'online.confirmSurrender' : 'gameUI.confirmSurrender'))) return
    const play = state.isMultiplayer ? online.send : dispatch
    play({ type: 'SURRENDER' })
  }

  return (
    <button type="button" className={className} onClick={surrender} aria-label={label} title={label}>
      {children || label}
    </button>
  )
}
