import React, { useContext } from 'react'
import { CHOSEN_POWERS, HERO_POWER_OPTIONS } from '../utils/constants.js'
import { GameContext } from '../context/GameContext'
import { useLanguage } from '../context/LanguageContext'
import { gameAPI } from '../utils/api.js'
import useSetupStep from '../hooks/useSetupStep.js'
import Icon from './icons.jsx'
import { AbilityIcon } from './PixelArt.jsx'
import SavePresetPanel from './SavePresetPanel.jsx'
import SetupFooter from './SetupFooter.jsx'
import SetupHeader from './SetupHeader.jsx'
import Tile from './Tile.jsx'

export default function HeroPowerSetup() {
  const { state, dispatch } = useContext(GameContext)
  const { t, tr } = useLanguage()
  const pool = HERO_POWER_OPTIONS.P1
  const selected = state.selectedHeroPowers || []
  const step = useSetupStep('HeroPowers')
  const { presetEdit } = state

  const toggle = (id) => {
    if (step.confirmed || step.sending) return
    const newSelected = selected.includes(id)
      ? selected.filter(x => x !== id)
      : [...selected, id]

    dispatch({ type: 'SET_SELECTED_HERO_POWERS', payload: newSelected })
  }

  const handleStart = () => {
    if (presetEdit) {
      dispatch({ type: 'CONFIRM_POWERS' }) // on to the look and the saving (LookSetup)
    } else if (step.online) {
      step.confirm(
        () => gameAPI.selectHeroPowers(state.gameId, selected),
        t('setup.powersError')
      )
    } else {
      dispatch({ type: 'START_GAME' })
    }
  }

  return (
    <div className="hero-power-setup">
      <SetupHeader icon="flame" texts="setup.powers" count={selected.length} step={step} />

      <div className="hero-power-grid">
        {pool.map(power => (
          <Tile
            key={power.id}
            className="hero-power-card"
            selected={selected.includes(power.id)}
            disabled={selected.length >= CHOSEN_POWERS && !selected.includes(power.id)}
            onClick={() => toggle(power.id)}
          >
            <div className="power-icon"><AbilityIcon of={power} /></div>
            <div className="power-info">
              <div className="power-name">{tr(power.name)}</div>
              <div className="power-cost"><Icon name="mana" />{t('setup.powerCost', { cost: power.cost })}</div>
              <div className="power-description">{tr(power.description)}</div>
              {power.requiresTarget && (
                <div className="power-requirement">{t('setup.powerTarget')}</div>
              )}
            </div>
            {selected.includes(power.id) && (
              <div className="selected-badge"><Icon name="check" /></div>
            )}
          </Tile>
        ))}
      </div>

      {!presetEdit && <SavePresetPanel />}

      <SetupFooter
        step={step}
        ready={selected.length === CHOSEN_POWERS}
        missingLabel={t('setup.powersMissing', { count: CHOSEN_POWERS - selected.length })}
        confirmLabel={t(presetEdit ? 'setup.powersNext' : step.online ? 'setup.powersConfirm' : 'setup.powersStart')}
        confirmIcon={presetEdit ? 'next' : step.online ? 'check' : 'swords'}
        onConfirm={handleStart}
      />
    </div>
  )
}
