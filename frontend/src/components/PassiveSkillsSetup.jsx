import React, { useContext } from 'react'
import { HERO_PASSIVE_OPTIONS } from '../utils/constants.js'
import { GameContext } from '../context/GameContext.jsx'
import { useLanguage } from '../context/LanguageContext'
import { gameAPI } from '../utils/api.js'
import useSetupStep from '../hooks/useSetupStep.js'
import Icon from './icons.jsx'
import SetupFooter from './SetupFooter.jsx'
import SetupHeader from './SetupHeader.jsx'
import Tile from './Tile.jsx'

export default function PassiveSkillsSetup() {
  const { state, dispatch } = useContext(GameContext)
  const { t, tr } = useLanguage()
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
        t('setup.passivesError')
      )
    } else {
      dispatch({ type: 'GO_TO_DECK_SETUP' })
    }
  }

  return (
    <div className="passive-skills-setup">
      <SetupHeader icon="candle" texts="setup.passives" count={selected.length} step={step}>
        <p className="setup-note">{t('setup.passivesNote')}</p>
      </SetupHeader>

      <div className="passive-skills-grid">
        {pool.map(skill => (
          <Tile
            key={skill.id}
            className="passive-skill-card"
            selected={selected.includes(skill.id)}
            disabled={selected.length >= 3 && !selected.includes(skill.id)}
            onClick={() => toggle(skill.id)}
          >
            <div className="skill-icon-large"><Icon name={skill.icon} /></div>
            <div className="skill-content">
              <div className="skill-name">{tr(skill.name)}</div>
              <div className="skill-description">{tr(skill.description)}</div>
            </div>
            {selected.includes(skill.id) && (
              <div className="selected-badge">{selected.indexOf(skill.id) + 1}</div>
            )}
          </Tile>
        ))}
      </div>

      <SetupFooter
        step={step}
        ready={selected.length === 3}
        missingLabel={t('setup.passivesMissing', { count: 3 - selected.length })}
        confirmLabel={t(step.online ? 'setup.passivesConfirm' : 'setup.passivesNext')}
        confirmIcon={step.online ? 'check' : 'next'}
        onConfirm={handleNext}
      />
    </div>
  )
}
