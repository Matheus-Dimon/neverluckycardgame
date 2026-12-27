import React, { useContext } from 'react'
import { GameContext } from '../context/GameContext'
import { useLanguage } from '../context/LanguageContext'
import Icon from './icons'
import SurrenderButton from './SurrenderButton'
import '../styles/presets.css'

/** Confirm bar of a setup step. Stays visible while the options scroll behind it. */
export default function SetupFooter({ step, ready, missingLabel, confirmLabel, confirmIcon, onConfirm }) {
  const { state, dispatch } = useContext(GameContext)
  const { t } = useLanguage()
  const { confirmed, sending } = step
  // In the tutorial it waits for the lesson of the screen to end
  const enabled = ready && !confirmed && !sending && state.tutorialSetup?.confirm !== false

  return (
    <div className="setup-footer">
      {step.online && <SurrenderButton className="btn btn-small btn-danger" />}
      {state.presetEdit && !state.tutorialGuide && (
        <button className="btn" data-sfx="back" onClick={() => dispatch({ type: 'GO_TO_PRESETS' })}>
          {t('common.cancel')}
        </button>
      )}
      <button
        className="btn btn-primary"
        onClick={onConfirm}
        disabled={!enabled}
      >
        {confirmed ? <><Icon name="hourglass" /> {t('setup.confirmed')}</>
          : sending ? t('common.sending')
            : ready ? <>{confirmLabel} <Icon name={confirmIcon} /></>
              : missingLabel}
      </button>
    </div>
  )
}
