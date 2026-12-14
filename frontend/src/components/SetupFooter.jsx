import React, { useContext } from 'react'
import { GameContext } from '../context/GameContext'
import Icon from './icons'
import SurrenderButton from './SurrenderButton'
import '../styles/presets.css'

/** Confirm bar of a setup step. Stays visible while the options scroll behind it. */
export default function SetupFooter({ step, ready, missingLabel, confirmLabel, confirmIcon, onConfirm }) {
  const { state, dispatch } = useContext(GameContext)
  const { confirmed, sending } = step
  const enabled = ready && !confirmed && !sending

  return (
    <div className="setup-footer">
      {step.online && <SurrenderButton className="btn btn-small btn-danger" />}
      {state.presetEdit && (
        <button className="btn" data-sfx="back" onClick={() => dispatch({ type: 'GO_TO_PRESETS' })}>
          Cancelar
        </button>
      )}
      <button
        className="btn btn-primary"
        onClick={onConfirm}
        disabled={!enabled}
      >
        {confirmed ? <><Icon name="hourglass" /> Confirmado: aguardando o outro jogador...</>
          : sending ? 'Enviando...'
            : ready ? <>{confirmLabel} <Icon name={confirmIcon} /></>
              : missingLabel}
      </button>
    </div>
  )
}
