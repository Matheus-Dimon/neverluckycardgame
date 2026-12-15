import React, { useState } from 'react'
import { BACK_PRIORITY, useBackHandler } from '../native/backButton'
import { useLanguage } from '../context/LanguageContext'
import { moderationAPI } from '../utils/api'
import ErrorNote from './ErrorNote'

const REASONS = ['CHEATING', 'OFFENSIVE_NAME', 'HARASSMENT', 'OTHER']

/** Reports a player to the owner. onClose(sent) closes it. */
export default function ReportDialog({ username, onClose }) {
  const { t, serverMessage } = useLanguage()
  const [reason, setReason] = useState('CHEATING')
  const [details, setDetails] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  useBackHandler(() => { onClose(false); return true }, BACK_PRIORITY.DIALOG)

  const send = async (event) => {
    event.preventDefault()
    setBusy(true)
    try {
      await moderationAPI.report(username, reason, details.trim())
      onClose(true)
    } catch (failure) {
      setError(serverMessage(failure))
      setBusy(false)
    }
  }

  return (
    <div className="report-dialog" role="dialog" aria-modal="true" aria-label={t('moderation.reportTitle', { name: username })}>
      <form className="panel" onSubmit={send}>
        <h3>{t('moderation.reportTitle', { name: username })}</h3>
        <label htmlFor="report-reason">{t('moderation.reason')}</label>
        <select id="report-reason" value={reason} onChange={e => setReason(e.target.value)}>
          {REASONS.map(r => <option key={r} value={r}>{t(`moderation.reasons.${r}`)}</option>)}
        </select>
        <label htmlFor="report-details">{t('moderation.details')}</label>
        <textarea id="report-details" rows={3} maxLength={500} value={details} onChange={e => setDetails(e.target.value)} />
        <ErrorNote>{error}</ErrorNote>
        <div className="account-actions">
          <button type="submit" className="btn btn-primary" disabled={busy}>{t('moderation.send')}</button>
          <button type="button" className="btn" data-sfx="back" onClick={() => onClose(false)}>{t('moderation.cancel')}</button>
        </div>
      </form>
    </div>
  )
}
