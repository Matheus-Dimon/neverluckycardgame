import React, { useContext, useEffect, useState } from 'react'
import { GameContext } from '../context/GameContext'
import { useLanguage } from '../context/LanguageContext'
import { accountAPI, moderationAPI, shopAPI } from '../utils/api'
import ErrorNote from '../components/ErrorNote'
import Icon from '../components/icons'
import CommunityLinks from '../components/CommunityLinks'
import LegalLinks from '../components/LegalLinks'
import { openLegal } from '../native/platform'
import AdChoice from '../components/AdChoice'
import AdBanner from '../components/AdBanner'
import '../styles/presets.css'
import '../styles/account.css'

/** The player's own account: e-mail for recovering the password, blocked players, deleting it. */
export default function AccountPage({ onDeleted }) {
  const { dispatch } = useContext(GameContext)
  const { t, serverMessage } = useLanguage()
  const [account, setAccount] = useState(null)
  const [blocked, setBlocked] = useState([])
  const [loadError, setLoadError] = useState('')
  const [orders, setOrders] = useState([])

  const load = () => {
    accountAPI.get().then(setAccount).catch(error => setLoadError(serverMessage(error)))
    moderationAPI.blocked().then(setBlocked).catch(() => {})
    shopAPI.orders().then(setOrders).catch(() => {})
  }
  useEffect(load, [])

  const back = () => dispatch({ type: 'GO_TO_START_MENU' })

  return (
    <div className="presets-page account-page">
      <header className="account-header">
        <button type="button" className="btn btn-small" data-sfx="back" onClick={back}>{t('account.back')}</button>
        <h2><Icon name="helm" /> {t('account.title')}</h2>
      </header>

      <ErrorNote>{loadError}</ErrorNote>
      <AdBanner placement="profile" />

      {account && (
        <>
          <section className="panel account-section">
            <dl>
              <div className="record"><dt>{t('account.username')}</dt><dd>{account.username}</dd></div>
              <div className="record"><dt>{t('nickname.label')}</dt><dd>{account.nickname}</dd></div>
              <div className="record"><dt>{t('account.email')}</dt><dd>{account.email || '—'}</dd></div>
            </dl>
            <button type="button" className="btn btn-small" onClick={() => dispatch({ type: 'GO_TO_SHOP' })}>{t('nickname.inShop')}</button>
            {!account.email && <p className="account-warning">{t('account.noEmail')}</p>}
            <EmailForm current={account.email} onSaved={load} />
          </section>

          {orders.length > 0 && (
            <section className="panel account-section">
              <h3>{t('orders.title')}</h3>
              <p>{t('orders.help')}</p>
              <ul className="account-orders">
                {orders.map(order => (
                  <li key={order.id}>
                    <strong>{order.reference}</strong>
                    <span>{new Date(order.createdAt).toLocaleDateString()}</span>
                    <span>{(order.amountCents / 100).toLocaleString('pt-BR', { style: 'currency', currency: order.currency })}</span>
                    <span className={`order-status order-${order.status.toLowerCase()}`}>{t(`orders.status.${order.status}`)}</span>
                  </li>
                ))}
              </ul>
            </section>
          )}

          {account.admin && (
            <section className="panel account-section">
              <h3>{t('orders.adminTitle')}</h3>
              <button type="button" className="btn btn-small" onClick={() => dispatch({ type: 'GO_TO_ADMIN_ORDERS' })}>
                {t('orders.adminOpen')}
              </button>
            </section>
          )}

          <section className="panel account-section">
            <h3>{t('account.blockedTitle')}</h3>
            {blocked.length === 0 ? <p>{t('account.noneBlocked')}</p> : (
              <ul className="account-blocked">
                {blocked.map(name => (
                  <li key={name}>
                    <span>{name}</span>
                    <button type="button" className="btn btn-small"
                            onClick={() => moderationAPI.unblock(name).then(load).catch(() => {})}>
                      {t('account.unblock')}
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </section>

          {/* Closed by default and compact: it is there for who looks for it, not in the way */}
          <details className="panel account-section danger account-delete">
            <summary>{t('account.deleteTitle')}</summary>
            <p>{t('account.deleteText')}</p>
            <DeleteForm username={account.username} onDeleted={onDeleted} />
          </details>
        </>
      )}

      <footer className="account-footer">
        <LegalLinks onOpen={openLegal} />
        <AdChoice />
        <CommunityLinks />
      </footer>
    </div>
  )
}

function EmailForm({ current, onSaved }) {
  const { t, serverMessage } = useLanguage()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  const save = async (value) => {
    setBusy(true)
    setError('')
    setMessage('')
    try {
      await accountAPI.changeEmail(value, password)
      setMessage(t('account.emailSaved'))
      setEmail('')
      setPassword('')
      onSaved()
    } catch (failure) {
      setError(serverMessage(failure))
    } finally {
      setBusy(false)
    }
  }

  return (
    <form className="account-form" onSubmit={e => { e.preventDefault(); save(email.trim()) }}>
      <div className="form-group">
        <label htmlFor="account-email">{t('account.newEmail')}</label>
        <input id="account-email" type="email" autoComplete="email" value={email} onChange={e => setEmail(e.target.value)} />
      </div>
      <div className="form-group">
        <label htmlFor="account-email-password">{t('account.currentPassword')}</label>
        <input id="account-email-password" type="password" autoComplete="current-password" value={password}
               onChange={e => setPassword(e.target.value)} required />
      </div>
      <ErrorNote>{error}</ErrorNote>
      {message && <p className="account-ok" role="status">{message}</p>}
      <div className="account-actions">
        <button type="submit" className="btn btn-primary" disabled={busy || !email.trim() || !password}>{t('account.saveEmail')}</button>
        {current && (
          <button type="button" className="btn" disabled={busy || !password} onClick={() => save('')}>{t('account.removeEmail')}</button>
        )}
      </div>
    </form>
  )
}

function DeleteForm({ username, onDeleted }) {
  const { t, serverMessage } = useLanguage()
  const [typed, setTyped] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  const remove = async (event) => {
    event.preventDefault()
    setBusy(true)
    setError('')
    try {
      await accountAPI.remove(password, typed)
      alert(t('account.deleted'))
      onDeleted()
    } catch (failure) {
      setError(serverMessage(failure))
      setBusy(false)
    }
  }

  return (
    <form className="account-form account-delete-form" onSubmit={remove}>
      <div className="form-group">
        <label htmlFor="delete-username">{t('account.typeUsername', { username })}</label>
        <input id="delete-username" type="text" autoComplete="off" value={typed} onChange={e => setTyped(e.target.value)} required />
      </div>
      <div className="form-group">
        <label htmlFor="delete-password">{t('account.currentPassword')}</label>
        <input id="delete-password" type="password" autoComplete="current-password" value={password}
               onChange={e => setPassword(e.target.value)} required />
      </div>
      <ErrorNote>{error}</ErrorNote>
      <button type="submit" className="btn btn-small btn-danger" disabled={busy || typed !== username || !password}>
        {busy ? t('account.deleting') : t('account.deleteButton')}
      </button>
    </form>
  )
}
