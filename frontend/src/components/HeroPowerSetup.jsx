import React, { useContext, useState } from 'react'
import { HERO_POWER_OPTIONS } from '../utils/constants.js'
import { GameContext } from '../context/GameContext'
import { gameAPI, presetsAPI } from '../utils/api.js'
import { sfx } from '../utils/sfx.js'
import useSetupStep from '../hooks/useSetupStep.js'
import Icon from './icons.jsx'
import SavePresetPanel from './SavePresetPanel.jsx'
import SetupFooter from './SetupFooter.jsx'
import Tile from './Tile.jsx'

export default function HeroPowerSetup() {
  const { state, dispatch } = useContext(GameContext)
  const pool = HERO_POWER_OPTIONS.P1
  const selected = state.selectedHeroPowers || []
  const step = useSetupStep('HeroPowers')
  const [savingPreset, setSavingPreset] = useState(false)
  const { presetEdit } = state

  const toggle = (id) => {
    if (step.confirmed || step.sending || savingPreset) return
    const newSelected = selected.includes(id)
      ? selected.filter(x => x !== id)
      : [...selected, id]

    dispatch({ type: 'SET_SELECTED_HERO_POWERS', payload: newSelected })
  }

  const savePreset = async () => {
    setSavingPreset(true)
    try {
      await presetsAPI.save(presetEdit.slot, {
        name: presetEdit.name.trim() || `Deck ${presetEdit.slot}`,
        passiveSkills: state.selectedPassiveSkills,
        deckCards: state.selectedDeckCards,
        heroPowers: selected,
      })
      dispatch({ type: 'GO_TO_PRESETS' })
    } catch (error) {
      console.error('Failed to save preset:', error)
      sfx.play('error')
      alert('Não foi possível salvar a configuração. Tente novamente.')
      setSavingPreset(false)
    }
  }

  const handleStart = () => {
    if (presetEdit) {
      savePreset()
    } else if (step.online) {
      step.confirm(
        () => gameAPI.selectHeroPowers(state.gameId, selected),
        'Erro ao enviar poderes de herói. Tente novamente.'
      )
    } else {
      dispatch({ type: 'START_GAME' })
    }
  }

  const getEffectDescription = (power) => {
    switch(power.effect) {
      case 'damage': return `Causa ${power.amount} de dano`
      case 'heal': return `Restaura ${power.amount} de vida`
      case 'armor': return `Ganha ${power.amount} de armadura`
      case 'draw': return `Compra ${power.amount} carta(s)`
      default: return power.description || 'Efeito especial'
    }
  }

  return (
    <div className="hero-power-setup">
      <div className="setup-header">
        <h2><Icon name="flame" />Escolha seus Poderes de Herói</h2>
        <p className="setup-subtitle">
          Escolha exatamente 2 poderes • {selected.length} selecionados
        </p>
        {step.online && (
          <p className="opponent-status">
            {step.opponentConfirmed
              ? <><Icon name="check" /> Oponente já confirmou os poderes de herói</>
              : <><Icon name="hourglass" /> Oponente ainda está escolhendo poderes de herói</>
            }
          </p>
        )}
      </div>

      <div className="hero-power-grid">
        {pool.map(power => (
          <Tile
            key={power.id}
            className="hero-power-card"
            selected={selected.includes(power.id)}
            disabled={selected.length >= 2 && !selected.includes(power.id)}
            onClick={() => toggle(power.id)}
          >
            <div className="power-icon"><Icon name={power.icon} /></div>
            <div className="power-info">
              <div className="power-name">{power.name}</div>
              <div className="power-cost"><Icon name="mana" />{power.cost} mana</div>
              <div className="power-description">{getEffectDescription(power)}</div>
              {power.requiresTarget && (
                <div className="power-requirement">Requer alvo</div>
              )}
            </div>
            {selected.includes(power.id) && (
              <div className="selected-badge"><Icon name="check" /></div>
            )}
          </Tile>
        ))}
      </div>

      {presetEdit ? (
        <div className="save-preset panel-flat">
          <h3><Icon name="quill" /> Nome da configuração</h3>
          <div className="save-preset-row">
            <input
              type="text"
              maxLength={30}
              placeholder={`Deck ${presetEdit.slot}`}
              aria-label="Nome da configuração"
              value={presetEdit.name}
              onChange={e => dispatch({ type: 'SET_PRESET_NAME', payload: e.target.value })}
            />
          </div>
        </div>
      ) : (
        <SavePresetPanel />
      )}

      <SetupFooter
        step={{ ...step, sending: step.sending || savingPreset }}
        ready={selected.length === 2}
        missingLabel={`Escolha ${2 - selected.length} poder(es)`}
        confirmLabel={presetEdit ? 'Salvar configuração' : step.online ? 'Confirmar Poderes' : 'Começar Jogo!'}
        confirmIcon={presetEdit ? 'chest' : step.online ? 'check' : 'swords'}
        onConfirm={handleStart}
      />
    </div>
  )
}
