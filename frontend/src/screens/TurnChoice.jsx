import React, { useContext } from 'react'
import { GameContext } from '../context/GameContext'
import { useLanguage } from '../context/LanguageContext'
import ClaimVictory from '../components/ClaimVictory'
import Icon from '../components/icons'
import SurrenderButton from '../components/SurrenderButton'
import TurnTimer from '../components/TurnTimer'
import useSetupStep from '../hooks/useSetupStep'
import { gameAPI } from '../utils/api'
import { opponentName } from '../utils/helpers'
import { decideTurn, unluckyTurn } from '../utils/turnDecision'
import '../styles/presets.css'
import '../styles/turn.css'

/** Right before any match: each side says whether it wants to play first or second. */
export default function TurnChoice() {
  const { state, dispatch } = useContext(GameContext)
  const { online, sending, confirm } = useSetupStep('TurnChoice')
  const { t, tr } = useLanguage()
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
            ? t(state.wantsFirst ? 'turn.waitingFirst' : 'turn.waitingSecond', { name: opponentName(state, tr) })
            : t('turn.subtitle')}
        </p>
      </div>

      {/* Ranked gives a limited time here too; the server answers for whoever runs out */}
      {online && state.ranked && state.turnEndsAt && (
        <div className="deck-timer">
          <TurnTimer endsAt={state.turnEndsAt} total={state.turnSeconds} label="ranked.turnChoiceTimeLeft" mine={!waiting} />
          <p>{t(waiting ? 'ranked.opponentTurnChoiceTime' : 'ranked.turnChoiceTimeNote')}</p>
        </div>
      )}

      {!waiting && (
        <div className="turn-options">
          {[['first', 'sword', true], ['second', 'shield', false]].map(([key, icon, first]) => (
            <button key={key} type="button" className="turn-option tile" disabled={sending} onClick={() => choose(first)}>
              <Icon name={icon} />
              <strong>{t(`turn.${key}`)}</strong>
              <span>{t(`turn.${key}Details`)}</span>
            </button>
          ))}
        </div>
      )}

      <ClaimVictory waiting={waiting} />
      {online ? (
        <SurrenderButton className="btn btn-small btn-danger" />
      ) : (
        <button
          type="button"
          className="btn"
          data-sfx="back"
          onClick={() => dispatch({ type: state.challenge ? 'GO_TO_CHALLENGE' : 'GO_TO_START_MENU' })}
        >
          <Icon name="back" /> {t('turn.back')}
        </button>
      )}
    </div>
  )
}
