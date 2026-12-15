import React, { useState } from 'react'
import { useLanguage } from '../context/LanguageContext'
import { authAPI } from '../utils/api'
import ErrorNote from '../components/ErrorNote'

/** Opened from the e-mail link (/reset-password?token=...): chooses the new password. */
export default function ResetPasswordPage({ token, onDone }) {
  const { t, serverMessage } = useLanguage()
  const [password, setPassword] = useState('')
  const [confirm, setConfirm] = useState('')
  const [state, setState] = useState('idle') // idle | saving | done
  const [error, setError] = useState('')

  const submit = async (event) => {
    event.preventDefault()
    if (password.length < 8) return setError(t('passwordTooShort'))
    if (password !== confirm) return setError(t('passwordsDontMatch'))
    setState('saving')
    setError('')
    try {
      await authAPI.resetPassword(token, password)
      setState('done')
    } catch (failure) {
      setError(serverMessage(failure))
      setState('idle')
    }
  }

  return (
    <div className="auth-page">
      <div className="auth-form panel">
        <h2>{t('reset.title')}</h2>
        {state === 'done' ? (
          <>
            <p className="auth-note" role="status">{t('reset.done')}</p>
            <button className="btn btn-primary" onClick={onDone}>{t('reset.goLogin')}</button>
          </>
        ) : (
          <form onSubmit={submit}>
            <div className="form-group">
              <label htmlFor="reset-password">{t('reset.newPassword')}</label>
              <input id="reset-password" type="password" autoComplete="new-password" value={password}
                     onChange={e => { setPassword(e.target.value); setError('') }} required />
            </div>
            <div className="form-group">
              <label htmlFor="reset-confirm">{t('confirmPasswordLabel')}</label>
              <input id="reset-confirm" type="password" autoComplete="new-password" value={confirm}
                     onChange={e => { setConfirm(e.target.value); setError('') }} required />
            </div>
            <ErrorNote>{error}</ErrorNote>
            <button type="submit" className="btn btn-primary" disabled={state === 'saving' || !token}>
              {state === 'saving' ? t('reset.saving') : t('reset.save')}
            </button>
          </form>
        )}
      </div>
    </div>
  )
}
