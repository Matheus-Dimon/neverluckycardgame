import React, { useEffect, useRef, useState } from 'react'
import { useLanguage } from '../context/LanguageContext'
import { accountAPI, shopAPI } from '../utils/api'
import { cosmetics, formatPrice, itemOf, useCosmetics } from '../utils/cosmetics'
import ItemName from './ItemName'
import ErrorNote from './ErrorNote'
import { onResume } from '../native/platform'
import { BACK_PRIORITY, useBackHandler } from '../native/backButton'
import { pendingOrder } from '../utils/pendingOrder'
import { monetization } from '../utils/monetization'
import { sfx } from '../utils/sfx'
import Icon from './icons'

const OPEN = ['CREATED', 'PENDING']
const POLL_MS = 5000

const newKey = () => (globalThis.crypto?.randomUUID?.() || `${Date.now()}-${Math.random().toString(16).slice(2)}`)

/**
 * Buying one product by Pix. This screen never decides that something was paid: it shows the
 * order as the server has it, asking again every few seconds, and only the server's PAID shows
 * the items as yours. resumeOrderId reopens an order that was waiting when the player left (for
 * the bank's app, for instance): it is asked to the server again as soon as the game is back.
 */
export default function Checkout({ product, onClose, onCollection, onPaid, resumeOrderId = null }) {
  const { t, serverMessage } = useLanguage()
  const { catalog, equipped } = useCosmetics()
  const [email, setEmail] = useState('')
  const [hasEmail, setHasEmail] = useState(false)
  const [order, setOrder] = useState(null)
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const [copied, setCopied] = useState(false)
  const [now, setNow] = useState(Date.now())
  const key = useRef(newKey())

  const close = () => {
    pendingOrder.clear() // it stays listed in "My orders"; closing only stops following it here
    onClose()
  }
  useBackHandler(() => { close(); return true }, BACK_PRIORITY.DIALOG)

  useEffect(() => {
    if (resumeOrderId) shopAPI.order(resumeOrderId).then(setOrder).catch(() => pendingOrder.clear())
  }, [resumeOrderId])

  useEffect(() => {
    accountAPI.get().then(account => {
      if (account.email) {
        setEmail(account.email)
        setHasEmail(true)
      }
    }).catch(() => {})
  }, [])

  // While it waits: ask the server again, and count down the Pix
  const waiting = order && OPEN.includes(order.status)
  useEffect(() => {
    if (!waiting) return
    const poll = setInterval(() => {
      shopAPI.order(order.id).then(setOrder).catch(() => {})
    }, POLL_MS)
    const tick = setInterval(() => setNow(Date.now()), 1000)
    return () => {
      clearInterval(poll)
      clearInterval(tick)
    }
  }, [waiting, order?.id])

  // Back from the bank's app (or from another tab): ask at once instead of waiting for the next poll
  useEffect(() => {
    if (!waiting) return undefined
    return onResume(() => { shopAPI.order(order.id).then(setOrder).catch(() => {}) })
  }, [waiting, order?.id])

  // Remembered on the device only while the bank may still pay it
  useEffect(() => {
    if (!order) return
    if (OPEN.includes(order.status)) pendingOrder.set(order.id, order.productId || product.id)
    else pendingOrder.clear()
  }, [order?.id, order?.status])

  useEffect(() => {
    if (order?.status !== 'PAID') return
    sfx.play('purchase')
    cosmetics.loadMine().catch(() => {})
    monetization.load()
    onPaid?.()
  }, [order?.status])

  // The pass and the supporter give no single item at checkout: what they are is said in words
  const service = product.kind === 'PASS' ? 'season' : product.kind === 'SUPPORTER' ? 'supporter' : product.kind === 'NICKNAME' ? 'nickname' : null

  const nameOf = (id) => {
    const item = itemOf(catalog, id)
    return item ? <ItemName item={item} /> : id
  }

  const start = async () => {
    setBusy(true)
    setError('')
    try {
      setOrder(await shopAPI.createOrder(product.id, key.current, email.trim()))
    } catch (err) {
      setError(serverMessage(err)) // the same key is kept: trying again cannot charge twice
    } finally {
      setBusy(false)
    }
  }

  const again = () => {
    key.current = newKey()
    setOrder(null)
    setError('')
  }

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(order.pixCode)
      setCopied(true)
      setTimeout(() => setCopied(false), 2500)
    } catch {
      setCopied(false)
    }
  }

  const left = order?.expiresAt ? Math.max(0, Math.floor((Date.parse(order.expiresAt) - now) / 1000)) : null
  const clock = left == null ? '' : `${Math.floor(left / 60)}:${String(left % 60).padStart(2, '0')}`

  return (
    <div className="checkout-backdrop" role="dialog" aria-modal="true" aria-labelledby="checkout-title">
      <div className="panel checkout">
        <header className="checkout-header">
          <h3 id="checkout-title"><Icon name="coins" /> {t('checkout.title')}</h3>
          <button type="button" className="btn btn-small" data-sfx="back" onClick={close}>{t('checkout.close')}</button>
        </header>

        {order?.test && <p className="checkout-test">{t('checkout.testMode')}</p>}

        {product.kind === 'SET' && <p className="checkout-note">{t(`sets.names.${product.id}`)}</p>}
        <ul className="checkout-items">
          {product.items.map(id => <li key={id}>{nameOf(id)}</li>)}
          {product.kind === 'PACK' && <li>{t('founder.credits')}</li>}
          {service && <li>{t(`${service}.checkoutLine`)}</li>}
        </ul>
        <p className="checkout-total">{formatPrice(product)} <span>{t('checkout.pixOnly')}</span></p>

        {!order && (
          <>
            <p className="checkout-note">{t('checkout.how')}</p>
            <label className="checkout-email">
              {t('checkout.email')}
              <input type="email" value={email} onChange={e => setEmail(e.target.value)} disabled={busy}
                placeholder={t('emailPlaceholder')} autoComplete="email" />
              <small>{hasEmail ? t('checkout.emailFromAccount') : t('checkout.emailWhy')}</small>
            </label>
            <ErrorNote>{error}</ErrorNote>
            <button type="button" className="btn" disabled={busy || !email.trim()} onClick={start}>
              {busy ? t('checkout.creating') : error ? t('checkout.retry') : t('checkout.generate')}
            </button>
          </>
        )}

        {order && (
          <p className="checkout-ref">{t('checkout.orderNumber')} <strong>{order.reference}</strong></p>
        )}

        {waiting && (
          <div className="checkout-pix">
            {order.pixImage
              ? <img className="checkout-qr" src={`data:image/png;base64,${order.pixImage}`} alt={t('checkout.qrAlt')} />
              : <p className="checkout-noqr">{t('checkout.noQr')}</p>}
            <label className="checkout-code">
              {t('checkout.copyPaste')}
              <textarea readOnly value={order.pixCode || ''} rows={3} onFocus={e => e.target.select()} />
            </label>
            <button type="button" className="btn btn-small" onClick={copy}>{copied ? t('checkout.copied') : t('checkout.copy')}</button>
            <p className="checkout-wait">
              {t('checkout.waiting')} {clock && <span>{t('checkout.expiresIn', { time: clock })}</span>}
            </p>
          </div>
        )}

        {order?.status === 'PAID' && (
          <div className="checkout-done">
            <p className="checkout-ok"><Icon name="check" /> {t('checkout.paid')}</p>
            {service && <p>{t(`${service}.paidLine`)}</p>}
            {order.items.length > 0 && <p>{t('checkout.granted')}</p>}
            <ul className="checkout-granted">
              {order.items.map(id => {
                const item = itemOf(catalog, id)
                const wearing = Object.values(equipped).includes(id)
                return (
                  <li key={id}>
                    <span>{nameOf(id)}</span>
                    {item && (wearing
                      ? <em>{t('shop.wearing')}</em>
                      : <button type="button" className="btn btn-small" onClick={() => cosmetics.equip(id).catch(err => setError(serverMessage(err)))}>
                          {t('shop.equip')}
                        </button>)}
                  </li>
                )
              })}
            </ul>
            <ErrorNote>{error}</ErrorNote>
            <p className="checkout-note">{t('checkout.whereToEquip')}</p>
            <button type="button" className="btn" onClick={onCollection}>{t('checkout.toCollection')}</button>
          </div>
        )}

        {order && ['EXPIRED', 'CANCELED'].includes(order.status) && (
          <div className="checkout-done">
            <p className="checkout-fail">
              {order.statusDetail === 'provider_error' ? t('checkout.providerDown') : t(`checkout.status.${order.status}`)}
            </p>
            <button type="button" className="btn" onClick={again}>{t('checkout.newPix')}</button>
          </div>
        )}

        {order?.status === 'REFUNDED' && <p className="checkout-fail">{t('checkout.status.REFUNDED')}</p>}
      </div>
    </div>
  )
}
