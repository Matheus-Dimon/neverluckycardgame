import React, { useContext, useState } from 'react'
import { GameContext } from '../context/GameContext'
import { useLanguage } from '../context/LanguageContext'
import ErrorNote from '../components/ErrorNote'
import Icon from '../components/icons'
import DeckGallery from '../components/DeckGallery'
import usePresets from '../hooks/usePresets'
import '../styles/presets.css'

/** The account's 3 saved setups: create, edit and delete them outside of a game. */
export default function PresetsPage() {
  const { state, dispatch } = useContext(GameContext)
  // In the tutorial only making a deck is on offer
  const lesson = !!state.tutorialGuide
  const { t } = useLanguage()
  const { presets, failed, load, remove, slots, count } = usePresets()
  const [error, setError] = useState('')
  // at 'look' or 'talents': the same editing, opened on the screen where that is chosen
  const edit = (preset, at) => dispatch({ type: 'EDIT_PRESET', payload: { ...preset, at } })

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
        <DeckGallery
          slots={slots}
          presets={presets}
          preferEmpty={lesson}
          emptyNote={t('presets.emptyCreate')}
          actions={(preset, slot) => preset ? (
            <>
              <button className="btn btn-primary deck-main" onClick={() => edit(preset)}>{t('presets.edit')}</button>
              {!lesson && <button className="btn btn-small" onClick={() => edit(preset, 'talents')}><Icon name="star" /> {t('presets.editTalents')}</button>}
              {!lesson && <button className="btn btn-small" onClick={() => edit(preset, 'look')}><Icon name="star" /> {t('presets.editLook')}</button>}
              {!lesson && <button className="btn btn-small btn-danger deck-remove" onClick={() => handleRemove(preset)}>{t('presets.remove')}</button>}
            </>
          ) : (
            <button className="btn btn-primary deck-main" onClick={() => edit({ slot })}>{t('presets.create')}</button>
          )}
        />
      )}

      <div className="presets-back">
        <button className="btn" data-sfx="back" onClick={() => dispatch({ type: 'GO_TO_START_MENU' })}><Icon name="back" /> {t('common.back')}</button>
      </div>
    </div>
  )
}
