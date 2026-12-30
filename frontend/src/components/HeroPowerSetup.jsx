import React, { useContext, useEffect, useState } from 'react'
import { CHOSEN_POWERS, HERO_POWER_OPTIONS } from '../utils/constants.js'
import { GameContext } from '../context/GameContext'
import { useLanguage } from '../context/LanguageContext'
import { gameAPI, presetsAPI } from '../utils/api.js'
import { sfx } from '../utils/sfx.js'
import { cosmetics, useCosmetics } from '../utils/cosmetics.js'
import { currentLook, lookPlaces, wearDeckLook } from '../utils/deckLook.js'
import useSetupStep from '../hooks/useSetupStep.js'
import Icon from './icons.jsx'
import { AbilityIcon } from './PixelArt.jsx'
import DeckLookPicker from './DeckLookPicker.jsx'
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
  const [savingPreset, setSavingPreset] = useState(false)
  const { presetEdit } = state
  const [deckHadPowers] = useState(selected.length === CHOSEN_POWERS)
  const { equipped } = useCosmetics()
  useEffect(() => { if (presetEdit) cosmetics.loadMine().catch(() => {}) }, [presetEdit])
  // The deck's look: the one it keeps, or, for a deck with none yet, what is worn now
  const deckLooks = (presetEdit?.looks ?? currentLook(equipped, state.selectedHero))
    .filter(entry => lookPlaces(state.selectedHero).includes(entry.split('=')[0]))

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
      const saved = await presetsAPI.save(presetEdit.slot, {
        name: presetEdit.name.trim() || `Deck ${presetEdit.slot}`,
        hero: state.selectedHero,
        passiveSkills: state.selectedPassiveSkills,
        deckCards: state.selectedDeckCards,
        heroPowers: selected,
        looks: deckLooks,
      })
      // The heroes of the menu are seen in it at once
      if (!state.tutorialGuide) await wearDeckLook(saved)
      // In the tutorial, the next lesson is playing with it
      dispatch({ type: state.tutorialGuide ? 'TUTORIAL_TO_LOADOUT' : 'GO_TO_PRESETS' })
    } catch (error) {
      console.error('Failed to save preset:', error)
      sfx.play('error')
      alert(t('presets.saveError'))
      setSavingPreset(false)
    }
  }

  const handleStart = () => {
    if (presetEdit) {
      savePreset()
    } else if (state.tutorialSetup) {
      dispatch({ type: 'TUTORIAL_NOTE', payload: { ready: true } })
    } else if (step.online) {
      step.confirm(
        () => gameAPI.selectHeroPowers(state.gameId, selected),
        t('setup.powersError')
      )
    } else {
      dispatch({ type: 'START_GAME' })
    }
  }

  // Who came only for the look sees only that; a deck still short of powers asks for them all the same
  const onlyLook = presetEdit?.at === 'look' && deckHadPowers
  const lookPicker = presetEdit && (
    <DeckLookPicker heroId={state.selectedHero} value={deckLooks} onChange={looks => dispatch({ type: 'SET_PRESET_LOOKS', payload: looks })} />
  )

  return (
    <div className="hero-power-setup">
      {onlyLook ? (
        <div className="setup-header">
          <h2><Icon name="star" />{t('presets.lookTitle')}</h2>
          <p className="setup-subtitle">{presetEdit.name}</p>
        </div>
      ) : <SetupHeader icon="flame" texts="setup.powers" count={selected.length} step={step} />}
      {presetEdit?.at === 'look' && lookPicker}

      {!onlyLook && <div className="hero-power-grid">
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
      </div>}

      {presetEdit ? (
        <>
        <div className="save-preset panel-flat">
          <h3><Icon name="quill" /> {t('presets.name')}</h3>
          <div className="save-preset-row">
            <input
              type="text"
              maxLength={30}
              placeholder={`Deck ${presetEdit.slot}`}
              aria-label={t('presets.name')}
              value={presetEdit.name}
              onChange={e => dispatch({ type: 'SET_PRESET_NAME', payload: e.target.value })}
            />
          </div>
        </div>
        {presetEdit.at !== 'look' && lookPicker}
        </>
      ) : !state.tutorialSetup && (
        <SavePresetPanel />
      )}

      <SetupFooter
        step={{ ...step, sending: step.sending || savingPreset }}
        ready={selected.length === CHOSEN_POWERS}
        missingLabel={t('setup.powersMissing', { count: CHOSEN_POWERS - selected.length })}
        confirmLabel={t(presetEdit ? 'presets.saveButton' : step.online ? 'setup.powersConfirm' : 'setup.powersStart')}
        confirmIcon={presetEdit ? 'chest' : step.online ? 'check' : 'swords'}
        onConfirm={handleStart}
      />
    </div>
  )
}
