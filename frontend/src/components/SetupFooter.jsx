import React, { useContext } from 'react'
import { GameContext } from '../context/GameContext'
import SurrenderButton from './SurrenderButton'
import '../styles/presets.css'

/** Confirm bar of a setup step. Stays visible while the options scroll behind it. */
export default function SetupFooter({ step, ready, missingLabel, confirmLabel, onConfirm }) {
  const { state, dispatch } = useContext(GameContext)
  const { confirmed, sending } = step
  const enabled = ready && !confirmed && !sending

  return (
    <div className="setup-footer">
      {step.online && <SurrenderButton className="leave-button" />}
      {state.presetEdit && (
        <button className="btn" onClick={() => dispatch({ type: 'GO_TO_PRESETS' })}>
          Cancelar
        </button>
      )}
      <button
        className={`btn btn-primary ${enabled ? '' : 'btn-disabled'}`}
        onClick={onConfirm}
        disabled={!enabled}
      >
        {confirmed ? '✅ Confirmado — aguardando o outro jogador...'
          : sending ? 'Enviando...'
            : ready ? confirmLabel
              : missingLabel}
      </button>
    </div>
  )
}
