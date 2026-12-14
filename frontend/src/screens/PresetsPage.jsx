import React, { useContext, useState } from 'react'
import { GameContext } from '../context/GameContext'
import { useLanguage } from '../context/LanguageContext'
import ErrorNote from '../components/ErrorNote'
import Icon from '../components/icons'
import PresetCard from '../components/PresetCard'
import usePresets, { PRESET_SLOTS } from '../hooks/usePresets'
import '../styles/presets.css'

/** The account's 3 saved setups: create, edit and delete them outside of a game. */
export default function PresetsPage() {
  const { dispatch } = useContext(GameContext)
  const { t } = useLanguage()
  const { presets, failed, load, remove } = usePresets()
  const [error, setError] = useState('')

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
        <p className="setup-subtitle">{t('presets.subtitle')}</p>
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
          {PRESET_SLOTS.map(slot => {
            const preset = presets.find(p => p.slot === slot)
            return (
              <PresetCard key={slot} slot={slot} preset={preset}>
                {preset ? (
                  <>
                    <button className="btn btn-small" onClick={() => edit(preset)}>{t('presets.edit')}</button>
                    <button className="btn btn-small btn-danger" onClick={() => handleRemove(preset)}>{t('presets.remove')}</button>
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
