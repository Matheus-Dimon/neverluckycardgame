import React, { useContext, useState } from 'react'
import { GameContext } from '../context/GameContext'
import Icon from './icons'
import usePresets, { PRESET_SLOTS } from '../hooks/usePresets'
import '../styles/presets.css'

/** Saves the setup just assembled for a game into one of the account's 3 slots. */
export default function SavePresetPanel() {
  const { state } = useContext(GameContext)
  const { presets, failed, load, save } = usePresets()
  const [name, setName] = useState('')
  const [busy, setBusy] = useState(false)
  const [message, setMessage] = useState('')

  const complete = state.selectedPassiveSkills.length === 3
    && state.selectedDeckCards.length === 15
    && state.selectedHeroPowers.length === 2

  const handleSave = async (slot, current) => {
    if (current && !window.confirm(`Substituir "${current.name}"? A configuração antiga será perdida.`)) return
    const presetName = name.trim() || current?.name || `Deck ${slot}`
    setBusy(true)
    setMessage('')
    try {
      await save(slot, {
        name: presetName,
        passiveSkills: state.selectedPassiveSkills,
        deckCards: state.selectedDeckCards,
        heroPowers: state.selectedHeroPowers,
      })
      setMessage(`"${presetName}" salvo no espaço ${slot}.`)
    } catch (error) {
      console.error('Failed to save preset:', error)
      setMessage('Não foi possível salvar. Tente novamente.')
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="save-preset panel-flat">
      <h3><Icon name="chest" /> Salvar esta configuração (opcional)</h3>
      <p>Passivas, deck e poderes ficam guardados na sua conta para as próximas partidas.</p>

      {failed ? (
        <button className="btn" onClick={load}>Não foi possível carregar — tentar de novo</button>
      ) : !presets ? (
        <p>Carregando seus decks salvos...</p>
      ) : (
        <div className="save-preset-row">
          <input
            type="text"
            maxLength={30}
            placeholder="Nome da configuração"
            aria-label="Nome da configuração"
            value={name}
            onChange={e => setName(e.target.value)}
          />
          {PRESET_SLOTS.map(slot => {
            const current = presets.find(p => p.slot === slot)
            return (
              <button key={slot} className="btn btn-small" disabled={!complete || busy} onClick={() => handleSave(slot, current)}>
                {current ? `Substituir "${current.name}"` : `Espaço ${slot} (vazio)`}
              </button>
            )
          })}
        </div>
      )}
      {!complete && <p>Escolha os 2 poderes para poder salvar.</p>}
      {message && <p className="save-preset-message" role="status">{message}</p>}
    </div>
  )
}
