import React, { useContext } from 'react'
import { HERO_PASSIVE_OPTIONS } from '../utils/constants.js'
import { GameContext } from '../context/GameContext.jsx'
import { gameAPI } from '../utils/api.js'
import useSetupStep from '../hooks/useSetupStep.js'
import SetupFooter from './SetupFooter.jsx'

export default function PassiveSkillsSetup() {
  const { state, dispatch } = useContext(GameContext)
  const pool = HERO_PASSIVE_OPTIONS.P1
  const selected = state.selectedPassiveSkills || []
  const step = useSetupStep('PassiveSkills')

  const toggle = (id) => {
    if (step.confirmed || step.sending) return
    const newSelected = selected.includes(id) 
      ? selected.filter(x => x !== id) 
      : [...selected, id]
    
    dispatch({ type: 'SET_SELECTED_PASSIVE_SKILLS', payload: newSelected })
  }

  const handleNext = () => {
    if (step.online) {
      step.confirm(
        () => gameAPI.selectPassiveSkills(state.gameId, selected),
        'Erro ao enviar habilidades passivas. Tente novamente.'
      )
    } else {
      dispatch({ type: 'GO_TO_DECK_SETUP' })
    }
  }

  return (
    <div className="passive-skills-setup">
      <div className="setup-header">
        <h2>⚡ Escolha Suas Habilidades Passivas</h2>
        <p className="setup-subtitle">
          Escolha exatamente 3 habilidades • {selected.length}/3 selecionadas
        </p>
        {step.online && (
          <p className="opponent-status">
            {step.opponentConfirmed
              ? "✅ Oponente já confirmou as habilidades passivas"
              : "⏳ Oponente ainda está escolhendo habilidades passivas"
            }
          </p>
        )}
        <p className="setup-note">
          Essas habilidades estarão ativas durante toda a partida
        </p>
      </div>

      <div className="passive-skills-grid">
        {pool.map(skill => (
          <div 
            key={skill.id} 
            className={`passive-skill-card ${selected.includes(skill.id) ? 'selected' : ''} ${selected.length >= 3 && !selected.includes(skill.id) ? 'disabled' : ''}`} 
            onClick={() => {
              if (selected.length >= 3 && !selected.includes(skill.id)) return
              toggle(skill.id)
            }}
          >
            <div className="skill-icon-large">{skill.icon}</div>
            <div className="skill-content">
              <div className="skill-name">{skill.name}</div>
              <div className="skill-description">{skill.description}</div>
            </div>
            {selected.includes(skill.id) && (
              <div className="selected-badge">{selected.indexOf(skill.id) + 1}</div>
            )}
          </div>
        ))}
      </div>

      <SetupFooter
        step={step}
        ready={selected.length === 3}
        missingLabel={`Escolha ${3 - selected.length} habilidade(s)`}
        confirmLabel={step.online ? 'Confirmar Passivas ✓' : 'Próximo: Escolher Deck →'}
        onConfirm={handleNext}
      />
    </div>
  )
}
