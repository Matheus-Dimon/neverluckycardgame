import React, { useContext, useEffect, useState } from 'react'
import { GameContext } from '../context/GameContext'
import { useLanguage } from '../context/LanguageContext'
import ErrorNote from '../components/ErrorNote'
import Icon from '../components/icons'
import PresetCard from '../components/PresetCard'
import usePresets from '../hooks/usePresets'
import { cosmetics, useCosmetics } from '../utils/cosmetics'
import { currentLook } from '../utils/deckLook'
import '../styles/presets.css'

/** The account's 3 saved setups: create, edit and delete them outside of a game. */
export default function PresetsPage() {
  const { state, dispatch } = useContext(GameContext)
  // In the tutorial only making a deck is on offer
  const lesson = !!state.tutorialGuide
  const { t } = useLanguage()
  const { presets, failed, load, remove, save, slots, count } = usePresets()
  const [error, setError] = useState('')
  const { equipped } = useCosmetics()
  const [lookBusy, setLookBusy] = useState(null)
  useEffect(() => { cosmetics.loadMine().catch(() => {}) }, [])

  /** The look worn now becomes the deck's: it is put on whenever the deck is played. */
  const keepLook = async (preset) => {
    setError('')
    setLookBusy(preset.slot)
    try {
      const { slot, name, hero, passiveSkills, deckCards, heroPowers } = preset
      await save(slot, { name, hero, passiveSkills, deckCards, heroPowers, looks: currentLook(equipped, hero) })
    } catch (err) {
      console.error('Failed to keep the look:', err)
      setError(t('presets.lookError'))
    } finally {
      setLookBusy(null)
    }
  }

  const edit = (preset) => dispatch({ type: 'EDIT_PRESET', payload: preset })

  const handleRemove = async (preset) => {
    if (!window.confirm(t('presets.confirmRemove', { name: preset.name }))) return
    setError('')
    try {
      await remove(preset.slot)
    } catch (err) {
      console.error('Failed to delete preset:', err)
      setError(t('presets.removeError'))
    }
  }

  return (
    <div className="presets-page">
      <div className="setup-header">
        <h2><Icon name="chest" />{t('presets.title')}</h2>
        <p className="setup-subtitle">{t('presets.subtitle', { count })}</p>
      </div>
      <ErrorNote>{error}</ErrorNote>

      {failed ? (
        <p className="presets-status">
          {t('presets.loadError')}{' '}
          <button className="btn" onClick={load}>{t('common.retry')}</button>
        </p>
      ) : !presets ? (
        <p className="presets-status">{t('presets.loading')}</p>
      ) : (
        <div className="preset-grid">
          {slots.map(slot => {
            const preset = presets.find(p => p.slot === slot)
            return (
              <PresetCard key={slot} slot={slot} preset={preset}>
                {preset ? (
                  <>
                    <button className="btn btn-small" onClick={() => edit(preset)}>{t('presets.edit')}</button>
                    {!lesson && <button className="btn btn-small" disabled={lookBusy === preset.slot} title={t('presets.keepLookNote')} onClick={() => keepLook(preset)}>{t('presets.keepLookButton')}</button>}
                    {!lesson && <button className="btn btn-small btn-danger" onClick={() => handleRemove(preset)}>{t('presets.remove')}</button>}
                  </>
                ) : (
                  <button className="btn" onClick={() => edit({ slot })}>{t('presets.create')}</button>
                )}
              </PresetCard>
            )
          })}
        </div>
      )}

      <div className="presets-back">
        <button className="btn" data-sfx="back" onClick={() => dispatch({ type: 'GO_TO_START_MENU' })}><Icon name="back" /> {t('common.back')}</button>
      </div>
    </div>
  )
}
