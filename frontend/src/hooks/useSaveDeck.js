import { useContext, useState } from 'react'
import { GameContext } from '../context/GameContext'
import { useLanguage } from '../context/LanguageContext'
import { presetsAPI } from '../utils/api.js'
import { wearDeckLook } from '../utils/deckLook.js'
import { sfx } from '../utils/sfx.js'
import { encodeBuild } from '../utils/talents.js'

/** Saves the deck being edited (state.presetEdit) and leaves the editing. looks: left out, the deck keeps the look it had. */
export default function useSaveDeck() {
  const { state, dispatch } = useContext(GameContext)
  const { t } = useLanguage()
  const [saving, setSaving] = useState(false)

  const saveDeck = async (looks) => {
    const { presetEdit } = state
    setSaving(true)
    try {
      const saved = await presetsAPI.save(presetEdit.slot, {
        name: presetEdit.name.trim() || `Deck ${presetEdit.slot}`,
        hero: state.selectedHero,
        talents: encodeBuild(state.selectedTalents),
        passiveSkills: state.selectedPassiveSkills,
        deckCards: state.selectedDeckCards,
        heroPowers: state.selectedHeroPowers,
        looks,
      })
      // The heroes of the menu are seen in it at once
      if (looks && !state.tutorialGuide) await wearDeckLook(saved)
      // In the tutorial, the next lesson is playing with it
      dispatch({ type: state.tutorialGuide ? 'TUTORIAL_TO_LOADOUT' : 'GO_TO_PRESETS' })
    } catch (error) {
      console.error('Failed to save preset:', error)
      sfx.play('error')
      alert(t('presets.saveError'))
      setSaving(false)
    }
  }

  return { saving, saveDeck }
}
