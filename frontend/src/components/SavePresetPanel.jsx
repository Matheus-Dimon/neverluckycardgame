import React, { useContext, useEffect, useState } from 'react'
import { GameContext } from '../context/GameContext'
import { useLanguage } from '../context/LanguageContext'
import Icon from './icons'
import { CHOSEN_POWERS, DECK_MAX, DECK_MIN } from '../utils/constants.js'
import usePresets from '../hooks/usePresets'
import { cosmetics, useCosmetics } from '../utils/cosmetics.js'
import { currentLook, lookPlaces } from '../utils/deckLook.js'
import DeckLookPicker from './DeckLookPicker'
import '../styles/presets.css'

/** Saves the setup just assembled for a game into one of the account's 3 slots. */
export default function SavePresetPanel() {
  const { state } = useContext(GameContext)
  const { t } = useLanguage()
  const { presets, failed, load, save, slots } = usePresets()
  const [name, setName] = useState('')
  const [busy, setBusy] = useState(false)
  const [message, setMessage] = useState('')
  // The look worn now goes with the deck, and is put on again when it is played
  const { equipped } = useCosmetics()
  const [withLook, setWithLook] = useState(true)
  // Chosen place by place; until then, what is worn now
  const [chosenLook, setChosenLook] = useState(null)
  const look = (chosenLook ?? currentLook(equipped, state.selectedHero))
    .filter(entry => lookPlaces(state.selectedHero).includes(entry.split('=')[0]))
  useEffect(() => { cosmetics.loadMine().catch(() => {}) }, [])

  const complete = state.selectedPassiveSkills.length === 3
    && state.selectedDeckCards.length >= DECK_MIN && state.selectedDeckCards.length <= DECK_MAX
    && state.selectedHeroPowers.length === CHOSEN_POWERS

  const handleSave = async (slot, current) => {
    if (current && !window.confirm(t('presets.confirmReplace', { name: current.name }))) return
    const presetName = name.trim() || current?.name || `Deck ${slot}`
    setBusy(true)
    setMessage('')
    try {
      await save(slot, {
        name: presetName,
        hero: state.selectedHero,
        passiveSkills: state.selectedPassiveSkills,
        deckCards: state.selectedDeckCards,
        heroPowers: state.selectedHeroPowers,
        ...(withLook && { looks: look }),
      })
      setMessage(t('presets.saved', { name: presetName, slot }))
    } catch (error) {
      console.error('Failed to save preset:', error)
      setMessage(t('presets.saveError'))
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="save-preset panel-flat">
      <h3><Icon name="chest" /> {t('presets.saveTitle')}</h3>
      <p>{t('presets.saveDetails')}</p>

      {failed ? (
        <p>{t('presets.loadError')} <button className="btn btn-small" onClick={load}>{t('common.retry')}</button></p>
      ) : !presets ? (
        <p>{t('presets.loading')}</p>
      ) : (
        <div className="save-preset-row">
          <input
            type="text"
            maxLength={30}
            placeholder={t('presets.name')}
            aria-label={t('presets.name')}
            value={name}
            onChange={e => setName(e.target.value)}
          />
          {slots.map(slot => {
            const current = presets.find(p => p.slot === slot)
            return (
              <button key={slot} className="btn btn-small" disabled={!complete || busy} onClick={() => handleSave(slot, current)}>
                {current ? t('presets.replace', { name: current.name }) : t('presets.slotEmpty', { slot })}
              </button>
            )
          })}
        </div>
      )}
      <label className="save-preset-look">
        <input type="checkbox" checked={withLook} onChange={e => setWithLook(e.target.checked)} />
        {' '}{t('presets.keepLook')}
      </label>
      {withLook && <DeckLookPicker heroId={state.selectedHero} value={look} onChange={setChosenLook} />}
      {!complete && <p>{t('presets.incomplete')}</p>}
      {message && <p className="save-preset-message" role="status">{message}</p>}
    </div>
  )
}
