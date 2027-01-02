import React, { useContext, useEffect, useRef, useState } from 'react'
import { GameContext } from '../context/GameContext'
import { useLanguage } from '../context/LanguageContext'
import useSaveDeck from '../hooks/useSaveDeck.js'
import useSetupStep from '../hooks/useSetupStep.js'
import { cosmetics, useCosmetics } from '../utils/cosmetics.js'
import { currentLook, lookItems, lookPlaces } from '../utils/deckLook.js'
import DeckLookPicker from './DeckLookPicker.jsx'
import DeckLookStage from './DeckLookStage.jsx'
import Icon from './icons.jsx'
import SetupFooter from './SetupFooter.jsx'
import SetupHeader from './SetupHeader.jsx'
import '../styles/look-setup.css'

/**
 * The look of the deck being edited: the only place of the game where looks are chosen. The last screen of
 * the editing, where the deck gets its name and is saved, or the only one for who came just for it (at 'look').
 */
export default function LookSetup() {
  const { state, dispatch } = useContext(GameContext)
  const { t } = useLanguage()
  const step = useSetupStep('Look')
  const { saving, saveDeck } = useSaveDeck()
  const { equipped } = useCosmetics()
  useEffect(() => {
    cosmetics.loadCatalog().catch(() => {})
    cosmetics.loadMine().catch(() => {})
  }, [])

  // Saved or cancelled, the deck is no longer there while the screen still fades out: it goes on as it was
  const last = useRef(state)
  if (state.presetEdit) last.current = state
  const { presetEdit, selectedHero } = last.current

  // The deck's look: the one it keeps, or, for a deck with none yet, what is worn now
  const looks = (presetEdit.looks ?? currentLook(equipped, selectedHero))
    .filter(entry => lookPlaces(selectedHero).includes(entry.split('=')[0]))
  // A locked skin and a locked weapon being looked at on the hero, by type: only seen, never part of the deck
  const [trying, setTrying] = useState({})
  const look = (type, item) => setTrying(({ [type]: _, ...others }) => (item ? { ...others, [type]: item } : others))
  const choose = (next, type) => {
    look(type, null)
    if (!saving) dispatch({ type: 'SET_PRESET_LOOKS', payload: next })
  }

  return (
    <div className="look-setup">
      <SetupHeader icon="star" texts="setup.look" step={step} />
      <div className="look-columns">
        <DeckLookStage heroId={selectedHero} items={lookItems(looks)} trying={trying} onStop={() => setTrying({})} />
        <div className="look-choices">
          <DeckLookPicker heroId={selectedHero} value={looks} onChange={choose} trying={trying} onTry={look} />
          <div className="save-preset panel-flat">
            <h3><Icon name="quill" /> {t('presets.name')}</h3>
            <div className="save-preset-row">
              <input
                type="text"
                maxLength={30}
                placeholder={`Deck ${presetEdit.slot}`}
                aria-label={t('presets.name')}
                value={presetEdit.name}
                onChange={e => { if (state.presetEdit) dispatch({ type: 'SET_PRESET_NAME', payload: e.target.value }) }}
              />
            </div>
          </div>
        </div>
      </div>
      <SetupFooter
        step={{ ...step, sending: saving }}
        ready
        confirmLabel={t('presets.saveButton')}
        confirmIcon="chest"
        onConfirm={() => saveDeck(looks)}
      />
    </div>
  )
}
