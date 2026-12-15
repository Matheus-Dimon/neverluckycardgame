import React, { useState } from 'react'
import { useLanguage } from '../context/LanguageContext'
import { authAPI } from '../utils/api'
import ErrorNote from '../components/ErrorNote'

/** Asks for the link to a new password. Says the same whether the e-mail has an account or not. */
export default function ForgotPasswordPage({ onBack }) {
  const { t, serverMessage } = useLanguage()
  const [email, setEmail] = useState('')
  const [state, setState] = useState('idle') // idle | sending | sent
  const [error, setError] = useState('')

  const submit = async (event) => {
    event.preventDefault()
    if (!email.trim()) return setError(t('allFieldsRequired'))
    setState('sending')
    setError('')
    try {
      await authAPI.forgotPassword(email.trim())
      setState('sent')
    } catch (failure) {
      setError(serverMessage(failure))
      setState('idle')
    }
  }

  return (
    <div className="auth-page">
      <div className="auth-form panel">
        <h2>{t('forgot.title')}</h2>
        {state === 'sent' ? (
          <p className="auth-note" role="status">{t('forgot.sent')}</p>
        ) : (
          <form onSubmit={submit}>
            <p className="auth-note">{t('forgot.text')}</p>
            <div className="form-group">
              <label htmlFor="forgot-email">{t('account.email')}</label>
              <input id="forgot-email" type="email" autoComplete="email" value={email}
                     onChange={e => { setEmail(e.target.value); setError('') }} required />
            </div>
            <ErrorNote>{error}</ErrorNote>
            <button type="submit" className="btn btn-primary" disabled={state === 'sending'}>
              {state === 'sending' ? t('forgot.sending') : t('forgot.send')}
            </button>
          </form>
        )}
        <p className="auth-note small">{t('forgot.noEmail')}</p>
        <div className="auth-links">
          <button className="link-button" data-sfx="back" onClick={onBack}>{t('backToHome')}</button>
        </div>
      </div>
    </div>
  )
}
