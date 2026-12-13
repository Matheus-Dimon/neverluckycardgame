import React, { useContext } from 'react'
import { GameContext } from '../context/GameContext'
import SavePresetPanel from './SavePresetPanel'
import '../styles/presets.css'

const STEPS = [
  ['PassiveSkills', 'Habilidades passivas'],
  ['Deck', 'Deck'],
  ['HeroPowers', 'Poderes de herói'],
]

/** True when this player has confirmed every step of an online game's setup. */
export const isMySetupDone = (state) =>
  state.isMultiplayer && !!state.gameId
  && STEPS.every(([step]) => state[`${state.currentPlayerKey}${step}Complete`] === true)

/** Everything is confirmed on this side: the match starts as soon as the opponent finishes. */
export default function WaitingOpponent() {
  const { state } = useContext(GameContext)
  const opponent = state.currentPlayerKey === 'player1' ? 'player2' : 'player1'

  return (
    <div className="presets-page waiting-opponent">
      <div className="setup-header">
        <h2>Tudo pronto!</h2>
        <p className="setup-subtitle">A partida começa assim que o outro jogador confirmar.</p>
      </div>
      <ul className="waiting-steps" aria-label="Escolhas do oponente">
        <li>Escolhas do oponente:</li>
        {STEPS.map(([step, label]) => {
          const done = state[`${opponent}${step}Complete`] === true
          return <li key={step} className={done ? 'done' : ''}>{done ? '✅' : '⏳'} {label}</li>
        })}
      </ul>
      {state.isNewLoadout && <SavePresetPanel />}
    </div>
  )
}
