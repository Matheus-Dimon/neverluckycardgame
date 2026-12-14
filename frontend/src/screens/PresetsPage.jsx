import React, { useContext, useState } from 'react'
import { GameContext } from '../context/GameContext'
import ErrorNote from '../components/ErrorNote'
import Icon from '../components/icons'
import PresetCard from '../components/PresetCard'
import usePresets, { PRESET_SLOTS } from '../hooks/usePresets'
import '../styles/presets.css'

/** The account's 3 saved setups: create, edit and delete them outside of a game. */
export default function PresetsPage() {
  const { dispatch } = useContext(GameContext)
  const { presets, failed, load, remove } = usePresets()
  const [error, setError] = useState('')

  const edit = (preset) => dispatch({ type: 'EDIT_PRESET', payload: preset })

  const handleRemove = async (preset) => {
    if (!window.confirm(`Excluir "${preset.name}"? Não dá para desfazer.`)) return
    setError('')
    try {
      await remove(preset.slot)
    } catch (err) {
      console.error('Failed to delete preset:', err)
      setError('Não foi possível excluir. Tente novamente.')
    }
  }

  return (
    <div className="presets-page">
      <div className="setup-header">
        <h2><Icon name="chest" />Decks Salvos</h2>
        <p className="setup-subtitle">Guarde até 3 configurações de passivas, deck e poderes de herói na sua conta</p>
      </div>
      <ErrorNote>{error}</ErrorNote>

      {failed ? (
        <p className="presets-status">
          Não foi possível carregar seus decks.{' '}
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
                {preset ? (
                  <>
                    <button className="btn btn-small" onClick={() => edit(preset)}>Editar</button>
                    <button className="btn btn-small btn-danger" onClick={() => handleRemove(preset)}>Excluir</button>
                  </>
                ) : (
                  <button className="btn" onClick={() => edit({ slot })}>Criar</button>
                )}
              </PresetCard>
            )
          })}
        </div>
      )}

      <div className="presets-back">
        <button className="btn" data-sfx="back" onClick={() => dispatch({ type: 'GO_TO_START_MENU' })}><Icon name="back" /> Voltar</button>
      </div>
    </div>
  )
}
