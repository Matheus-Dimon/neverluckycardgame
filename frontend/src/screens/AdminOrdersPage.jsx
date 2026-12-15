import React, { useContext, useEffect, useState } from 'react'
import { GameContext } from '../context/GameContext'
import { useLanguage } from '../context/LanguageContext'
import { adminAPI } from '../utils/api'
import ErrorNote from '../components/ErrorNote'
import Icon from '../components/icons'
import '../styles/presets.css'
import '../styles/account.css'
import '../styles/cosmetics.css'

const STATUSES = ['', 'PENDING', 'PAID', 'EXPIRED', 'CANCELED', 'REFUNDED', 'CREATED']

/**
 * The owner's page of orders: find one by its number or by player, ask the provider again, and
 * see the payment notices that failed. Only for ADMIN_USERNAMES; the server checks every call.
 * In Portuguese only: it is for the owner.
 */
export default function AdminOrdersPage() {
  const { dispatch } = useContext(GameContext)
  const { serverMessage } = useLanguage()
  const [filter, setFilter] = useState({ id: '', username: '', status: '' })
  const [orders, setOrders] = useState([])
  const [alerts, setAlerts] = useState([])
  const [error, setError] = useState('')

  const search = (by = filter) => {
    setError('')
    adminAPI.orders(by).then(setOrders).catch(err => setError(serverMessage(err)))
  }

  useEffect(() => {
    search({})
    adminAPI.alerts().then(setAlerts).catch(() => {})
  }, [])

  const act = (promise) => promise.then(() => search()).catch(err => setError(serverMessage(err)))
  const money = (o) => (o.amountCents / 100).toLocaleString('pt-BR', { style: 'currency', currency: o.currency })
  const when = (iso) => iso ? new Date(iso).toLocaleString('pt-BR') : '—'

  return (
    <div className="presets-page account-page admin-orders">
      <header className="account-header">
        <button type="button" className="btn btn-small" data-sfx="back" onClick={() => dispatch({ type: 'GO_TO_ACCOUNT' })}>Voltar</button>
        <h2><Icon name="scroll" /> Pedidos</h2>
      </header>

      <form className="panel account-section admin-filter" onSubmit={e => { e.preventDefault(); search() }}>
        <label>Número <input value={filter.id} placeholder="NL-000123" onChange={e => setFilter({ ...filter, id: e.target.value })} /></label>
        <label>Jogador <input value={filter.username} onChange={e => setFilter({ ...filter, username: e.target.value })} /></label>
        <label>Situação
          <select value={filter.status} onChange={e => setFilter({ ...filter, status: e.target.value })}>
            {STATUSES.map(s => <option key={s} value={s}>{s || 'todas'}</option>)}
          </select>
        </label>
        <button type="submit" className="btn btn-small">Buscar</button>
      </form>

      <ErrorNote>{error}</ErrorNote>

      <section className="panel account-section">
        <h3>{orders.length} pedido(s)</h3>
        <div className="admin-table-wrap">
          <table className="admin-table">
            <thead>
              <tr><th>Número</th><th>Jogador</th><th>Produto</th><th>Valor</th><th>Situação</th><th>Criado</th><th>Pago</th><th /></tr>
            </thead>
            <tbody>
              {orders.map(o => (
                <tr key={o.id}>
                  <td>{o.reference}</td>
                  <td>{o.username}</td>
                  <td title={o.items.join(', ')}>{o.productId}</td>
                  <td>{money(o)}</td>
                  <td>{o.status}{o.statusDetail ? ` (${o.statusDetail})` : ''}</td>
                  <td>{when(o.createdAt)}</td>
                  <td>{when(o.paidAt)}</td>
                  <td className="admin-actions">
                    <button type="button" className="btn btn-small" onClick={() => act(adminAPI.check(o.id))}>Consultar provedor</button>
                    {o.provider === 'fake' && ['PENDING', 'PAID'].includes(o.status) && (
                      <button type="button" className="btn btn-small"
                        onClick={() => act(adminAPI.simulate(o.id, o.status === 'PENDING' ? 'PAID' : 'REFUNDED'))}>
                        Teste: {o.status === 'PENDING' ? 'simular pago' : 'simular reembolso'}
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <section className="panel account-section">
        <h3>Avisos do provedor com problema</h3>
        {alerts.length === 0 ? <p>Nenhum.</p> : (
          <ul className="account-blocked">
            {alerts.map(a => (
              <li key={a.id}><span>{when(a.createdAt)}</span><span>{a.outcome}</span><span>{a.orderId ? `NL-${String(a.orderId).padStart(6, '0')}` : '—'}</span></li>
            ))}
          </ul>
        )}
        <p>Reembolso: faça no painel do Mercado Pago. O aviso dele (ou "Consultar provedor") marca o pedido como reembolsado e retira os itens.</p>
      </section>
    </div>
  )
}
