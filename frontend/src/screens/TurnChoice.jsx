import React, { useContext } from 'react'
import { GameContext } from '../context/GameContext'
import { useLanguage } from '../context/LanguageContext'
import ClaimVictory from '../components/ClaimVictory'
import SurrenderButton from '../components/SurrenderButton'
import useSetupStep from '../hooks/useSetupStep'
import { gameAPI } from '../utils/api'
import { opponentName } from '../utils/helpers'
import { decideTurn, unluckyTurn } from '../utils/turnDecision'
import '../styles/turn.css'

/** Right before any match: each side says whether it wants to play first or second. */
export default function TurnChoice() {
  const { state, dispatch } = useContext(GameContext)
  const { online, sending, confirm } = useSetupStep('TurnChoice')
  const { t } = useLanguage()
  const waiting = online && state.wantsFirst !== null

  const choose = (first) => {
    if (online) confirm(() => gameAPI.chooseTurn(state.gameId, first), t('turn.sendError'))
    else dispatch({ type: 'CHOOSE_TURN', payload: (state.challenge?.story ? unluckyTurn : decideTurn)(first) })
  }

  return (
    <div className="turn-page">
      <div className="setup-header">
        <h2>{t('turn.title')}</h2>
        <p className="setup-subtitle">
          {waiting
            ? t(state.wantsFirst ? 'turn.waitingFirst' : 'turn.waitingSecond', { name: opponentName(state) })
            : t('turn.subtitle')}
        </p>
      </div>

      {!waiting && (
        <div className="turn-options">
          {[['first', '⚔️', true], ['second', '🛡️', false]].map(([key, icon, first]) => (
            <button key={key} type="button" className="turn-option" disabled={sending} onClick={() => choose(first)}>
              <span className="turn-option-icon">{icon}</span>
              <strong>{t(`turn.${key}`)}</strong>
              <span>{t(`turn.${key}Details`)}</span>
            </button>
          ))}
        </div>
      )}

      <ClaimVictory waiting={waiting} />
      {online ? (
        <SurrenderButton className="leave-button" />
      ) : (
        <button
          type="button"
          className="leave-button"
          onClick={() => dispatch({ type: state.challenge ? 'GO_TO_CHALLENGE' : 'GO_TO_START_MENU' })}
        >
          ← {t('turn.back')}
        </button>
      )}
    </div>
  )
}
