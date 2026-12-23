import React, { useContext } from 'react'
import { GameContext } from '../context/GameContext'
import { useLanguage } from '../context/LanguageContext'
import ClaimVictory from './ClaimVictory'
import Icon from './icons'
import SavePresetPanel from './SavePresetPanel'
import SurrenderButton from './SurrenderButton'
import TurnTimer from './TurnTimer'
import '../styles/presets.css'

// With the key of each one in translations.js
const STEPS = [
  ['Hero', 'presets.hero'],
  ['PassiveSkills', 'presets.passives'],
  ['Deck', 'presets.deck'],
  ['HeroPowers', 'presets.powers'],
]

/** True when this player has confirmed every step of an online game's setup. */
export const isMySetupDone = (state) =>
  state.isMultiplayer && !!state.gameId
  && STEPS.every(([step]) => state[`${state.currentPlayerKey}${step}Complete`] === true)

/** Everything is confirmed on this side: once the opponent finishes, both choose who plays first. */
export default function WaitingOpponent() {
  const { state } = useContext(GameContext)
  const { t } = useLanguage()
  const opponent = state.currentPlayerKey === 'player1' ? 'player2' : 'player1'

  return (
    <div className="presets-page waiting-opponent">
      <div className="setup-header">
        <h2>{t('setup.waitingTitle')}</h2>
        <p className="setup-subtitle">{t('setup.waitingSubtitle')}</p>
      </div>
      <ul className="waiting-steps panel" aria-label={t('setup.opponentChoices')}>
        <li className="record">{t('setup.opponentChoices')}</li>
        {STEPS.map(([step, label]) => {
          const done = state[`${opponent}${step}Complete`] === true
          return <li key={step} className={`record ${done ? 'done' : ''}`}><Icon name={done ? 'check' : 'hourglass'} /> {t(label)}</li>
        })}
      </ul>
      {state.ranked && state.turnEndsAt && (
        <div className="deck-timer">
          <TurnTimer endsAt={state.turnEndsAt} total={state.turnSeconds} label="ranked.deckTimeLeft" />
          <p>{t('ranked.opponentDeckTime')}</p>
        </div>
      )}
      {state.isNewLoadout && <SavePresetPanel />}
      <ClaimVictory waiting />
      <SurrenderButton className="btn btn-small btn-danger" />
    </div>
  )
}
