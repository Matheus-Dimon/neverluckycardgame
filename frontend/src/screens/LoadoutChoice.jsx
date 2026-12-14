import React, { useContext } from 'react'
import { GameContext } from '../context/GameContext'
import Icon from '../components/icons'
import PresetCard from '../components/PresetCard'
import SurrenderButton from '../components/SurrenderButton'
import usePresets, { PRESET_SLOTS } from '../hooks/usePresets'
import useSetupStep from '../hooks/useSetupStep'
import { gameAPI } from '../utils/api'
import '../styles/presets.css'

/** Entering a game: play with a saved setup or assemble a new one. */
export default function LoadoutChoice() {
  const { state, dispatch } = useContext(GameContext)
  const { presets, failed, load } = usePresets()
  const { online, sending, confirm } = useSetupStep('PassiveSkills')

  const play = (preset) => {
    if (online) {
      confirm(() => gameAPI.usePreset(state.gameId, preset.slot), 'Erro ao enviar a configuração. Tente novamente.')
    } else {
      dispatch({ type: 'APPLY_PRESET', payload: preset })
      dispatch({ type: 'START_GAME' })
    }
  }

  return (
    <div className="presets-page">
      <div className="setup-header">
        <h2><Icon name="swords" />Como você vai jogar?</h2>
        <p className="setup-subtitle">Use uma configuração salva ou monte uma nova</p>
      </div>

      {/* Never depends on the presets having loaded: playing must always be possible. */}
      <button className="btn btn-primary btn-wide new-loadout" disabled={sending} onClick={() => dispatch({ type: 'CREATE_NEW_LOADOUT' })}>
        <Icon name="cards" /> Montar nova configuração
      </button>

      {failed ? (
        <p className="presets-status">
          Não foi possível carregar seus decks salvos.{' '}
          <button className="btn" onClick={load}>Tentar de novo</button>
        </p>
      ) : !presets ? (
        <p className="presets-status">Carregando seus decks salvos...</p>
      ) : (
        <div className="preset-grid">
          {PRESET_SLOTS.map(slot => {
            const preset = presets.find(p => p.slot === slot)
            return (
              <PresetCard key={slot} slot={slot} preset={preset}>
                {preset && (
                  <button className="btn btn-small" disabled={sending} onClick={() => play(preset)}>
                    {sending ? 'Enviando...' : 'Jogar com este'}
                  </button>
                )}
              </PresetCard>
            )
          })}
        </div>
      )}

      <div className="presets-back">
        {online ? (
          <SurrenderButton className="btn btn-small btn-danger" />
        ) : (
          <button
            className="btn"
            data-sfx="back"
            onClick={() => dispatch({ type: state.challenge ? 'GO_TO_CHALLENGE' : 'GO_TO_START_MENU' })}
          >
            <Icon name="back" /> Voltar
          </button>
        )}
      </div>
    </div>
  )
}
