import React, { useEffect, useState } from 'react'
import { useLanguage } from '../context/LanguageContext'
import { accountAPI } from '../utils/api'
import { formatPrice } from '../utils/cosmetics'
import { sfx } from '../utils/sfx'
import ErrorNote from './ErrorNote'
import Icon from './icons'

/**
 * The name the others see. The first choice is free; each one after it spends a change bought here.
 * The server counts the changes. refresh: changes after a payment, to ask the server again.
 */
export default function NicknameBox({ product, canBuy, onBuy, refresh, onRenamed }) {
  const { t, serverMessage } = useLanguage()
  const [status, setStatus] = useState(null)
  const [name, setName] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [saved, setSaved] = useState('')

  useEffect(() => { accountAPI.nickname().then(setStatus).catch(() => {}) }, [refresh])
  if (!status) return null

  const free = !status.chosen
  const canChoose = free || status.changes > 0
  const wanted = name.trim()

  const save = async (event) => {
    event.preventDefault()
    if (!free && !window.confirm(t('nickname.confirm', { name: wanted }))) return
    setBusy(true)
    setError('')
    setSaved('')
    try {
      const now = await accountAPI.chooseNickname(wanted)
      setStatus(now)
      setName('')
      setSaved(t('nickname.saved', { name: now.name }))
      localStorage.setItem('username', now.name) // the rankings find the player's own line by it
      onRenamed?.(now.name)
      sfx.play('equip')
    } catch (err) {
      setError(serverMessage(err))
    } finally {
      setBusy(false)
    }
  }

  return (
    <section className="panel nickname-box">
      <h3><Icon name="helm" /> {t('nickname.title')}</h3>
      <p>{t('nickname.text')}</p>
      <p className="founder-facts">
        <span>{t('nickname.current', { name: status.name })}</span>
        <span>{free ? t('nickname.free') : status.changes > 0 ? t('nickname.changes', { count: status.changes }) : t('nickname.none')}</span>
      </p>
      {canChoose && (
        <form className="nickname-form" onSubmit={save}>
          <input type="text" aria-label={t('nickname.new')} placeholder={t('nickname.new')} minLength={3} maxLength={20}
            autoComplete="off" value={name} onChange={e => setName(e.target.value)} required />
          <button type="submit" className="btn btn-small" disabled={busy || wanted.length < 3}>{t('nickname.save')}</button>
        </form>
      )}
      <ErrorNote>{error}</ErrorNote>
      {saved && <p className="account-ok" role="status">{saved}</p>}
      {!free && product && (
        <div className="shop-item-actions">
          <span className="shop-price">{formatPrice(product)}</span>
          <button type="button" className="btn btn-small" disabled={!canBuy} title={canBuy ? undefined : t('shop.soonNote')} onClick={onBuy}>
            {canBuy ? t('shop.buy', { price: formatPrice(product) }) : t('shop.soon')}
          </button>
        </div>
      )}
    </section>
  )
}
