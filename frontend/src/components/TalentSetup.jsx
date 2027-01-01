import React, { useContext } from 'react'
import { GameContext } from '../context/GameContext'
import { useLanguage } from '../context/LanguageContext'
import useSaveDeck from '../hooks/useSaveDeck.js'
import useSetupStep from '../hooks/useSetupStep.js'
import { isReady } from '../hooks/usePresets.js'
import { TALENT_POINTS, spent } from '../utils/talents.js'
import SetupFooter from './SetupFooter.jsx'
import SetupHeader from './SetupHeader.jsx'
import { TalentBoard, TalentHead } from './TalentTree.jsx'

/**
 * The talents of the deck being edited: the only place where a tree is chosen for the matches. Each deck
 * keeps its own. The second screen of the editing, or the only one for who came just for it (at 'talents').
 */
export default function TalentSetup() {
  const { state, dispatch } = useContext(GameContext)
  const { t } = useLanguage()
  const step = useSetupStep('Talents')
  const { saving, saveDeck } = useSaveDeck()
  const { selectedHero, presetEdit } = state
  const build = state.selectedTalents || {}
  const onChange = (next) => { if (!saving) dispatch({ type: 'SET_SELECTED_TALENTS', payload: next }) }
  // A deck still short of cards or powers cannot be saved: it goes on through the other screens
  // (no presetEdit: already saved or cancelled, and the screen is still fading out)
  const onlyTalents = presetEdit?.at === 'talents'
    && isReady({ deckCards: state.selectedDeckCards, heroPowers: state.selectedHeroPowers })

  return (
    <div className="talent-setup">
      <SetupHeader icon="star" texts="setup.talents" count={spent(selectedHero, build)} complete={spent(selectedHero, build) === TALENT_POINTS} step={step}>
        {presetEdit?.name && <p className="setup-note">{presetEdit.name}</p>}
      </SetupHeader>
      <div className="talent-screen panel">
        <TalentHead heroId={selectedHero} build={build} onChange={onChange} />
        <TalentBoard heroId={selectedHero} build={build} onChange={onChange} />
      </div>
      <SetupFooter
        step={{ ...step, sending: saving }}
        ready
        confirmLabel={t(onlyTalents ? 'presets.saveButton' : 'setup.talentsNext')}
        confirmIcon={onlyTalents ? 'chest' : 'next'}
        onConfirm={() => (onlyTalents ? saveDeck() : dispatch({ type: 'CONFIRM_TALENTS' }))}
      />
    </div>
  )
}
