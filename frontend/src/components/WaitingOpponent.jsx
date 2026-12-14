import React, { useContext } from 'react'
import { GameContext } from '../context/GameContext'
import ClaimVictory from './ClaimVictory'
import Icon from './icons'
import SavePresetPanel from './SavePresetPanel'
import SurrenderButton from './SurrenderButton'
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

/** Everything is confirmed on this side: once the opponent finishes, both choose who plays first. */
export default function WaitingOpponent() {
  const { state } = useContext(GameContext)
  const opponent = state.currentPlayerKey === 'player1' ? 'player2' : 'player1'

  return (
    <div className="presets-page waiting-opponent">
      <div className="setup-header">
        <h2>Tudo pronto!</h2>
        <p className="setup-subtitle">Assim que o outro jogador confirmar, vocês escolhem quem começa.</p>
      </div>
      <ul className="waiting-steps panel" aria-label="Escolhas do oponente">
        <li className="record">Escolhas do oponente</li>
        {STEPS.map(([step, label]) => {
          const done = state[`${opponent}${step}Complete`] === true
          return <li key={step} className={`record ${done ? 'done' : ''}`}><Icon name={done ? 'check' : 'hourglass'} /> {label}</li>
        })}
      </ul>
      {state.isNewLoadout && <SavePresetPanel />}
      <ClaimVictory waiting />
      <SurrenderButton className="btn btn-small btn-danger" />
    </div>
  )
}
