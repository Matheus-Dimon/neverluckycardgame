import React, { useEffect, useState } from 'react'
import { useLanguage } from '../../context/LanguageContext'
import { portalAPI } from '../../utils/api'
import { portalEvents } from './events'

/*
 * The parts of the portal that come from the server: the news and the poll. While they come, a line
 * says so; if the server does not answer, the part is not shown at all (its section is :empty in
 * portal.css) and nothing else on the page waits for it.
 */
function useServer(load) {
  const [state, setState] = useState({ status: 'loading', data: null })
  useEffect(() => {
    let live = true
    load().then(data => live && setState({ status: 'ready', data }), () => live && setState({ status: 'failed', data: null }))
    return () => { live = false }
  }, []) // eslint-disable-line react-hooks/exhaustive-deps
  return [state, setState]
}

const inLanguage = (language, item, field) => (language === 'en' ? item[`${field}En`] || item[`${field}Pt`] : item[`${field}Pt`] || item[`${field}En`]) || ''

const SHOWN = 4

export function PortalNews({ titleId }) {
  const { t, language } = useLanguage()
  const [{ status, data }] = useServer(portalAPI.news)
  const [all, setAll] = useState(false)
  if (status === 'failed' || (status === 'ready' && !Array.isArray(data))) return null

  const news = data || []
  const date = new Intl.DateTimeFormat(language === 'en' ? 'en' : 'pt-BR', { dateStyle: 'medium' })
  const shown = all ? news : news.slice(0, SHOWN)
  return (
    <>
      <h2 id={titleId} className="carved">{t('portal.news.title')}</h2>
      {status === 'loading' && <p className="portal-section-lead" role="status">{t('portal.news.loading')}</p>}
      {status === 'ready' && news.length === 0 && <p className="portal-section-lead">{t('portal.news.empty')}</p>}
      <div className="portal-grid news">
        {shown.map(item => (
          <article key={item.id} className="portal-news panel-flat">
            {item.publishedAt && <time dateTime={item.publishedAt}>{date.format(new Date(item.publishedAt))}</time>}
            <h3>{inLanguage(language, item, 'title')}</h3>
            <p>{inLanguage(language, item, 'body')}</p>
          </article>
        ))}
      </div>
      {!all && news.length > SHOWN && (
        <button type="button" className="btn btn-small portal-more" onClick={() => setAll(true)}>{t('portal.news.more')}</button>
      )}
    </>
  )
}

/**
 * The poll: the question and each option's share for everyone; voting only with an account (one vote
 * per account, which can be changed). Without one, voting leads to signing up.
 */
export function PortalPoll({ titleId, user, onRegister }) {
  const { t, language } = useLanguage()
  const [{ status, data: poll }, setState] = useServer(portalAPI.poll)
  const [sending, setSending] = useState(null)
  const [failed, setFailed] = useState(false)
  if (status === 'failed' || (status === 'ready' && !poll?.id)) return null
  if (status === 'loading') return <p className="portal-section-lead" role="status">{t('portal.poll.loading')}</p>

  const vote = async (optionId) => {
    if (!user) { onRegister(); return }
    if (sending || optionId === poll.myOption) return
    setSending(optionId)
    setFailed(false)
    try {
      const updated = await portalAPI.vote(poll.id, optionId)
      setState({ status: 'ready', data: updated })
      portalEvents.voted()
    } catch {
      setFailed(true)
    } finally {
      setSending(null)
    }
  }

  const total = poll.total || 0
  return (
    <div className="portal-poll panel-flat">
      <h2 id={titleId} className="carved">{t('portal.poll.title')}</h2>
      <p className="portal-poll-question">{inLanguage(language, poll, 'question')}</p>
      <ul className="portal-poll-options">
        {poll.options.map(option => {
          const mine = option.id === poll.myOption
          return (
            <li key={option.id}>
              <button type="button" className={`portal-poll-option ${mine ? 'is-mine' : ''}`} aria-pressed={user ? mine : undefined}
                disabled={!!sending} onClick={() => vote(option.id)}>
                <span className="portal-poll-bar" style={{ width: `${option.percent}%` }} aria-hidden="true" />
                <span className="portal-poll-label">{inLanguage(language, option, 'label')}{mine && <small> · {t('portal.poll.yourVote')}</small>}</span>
                <span className="portal-poll-percent">{option.percent}%</span>
              </button>
            </li>
          )
        })}
      </ul>
      <p className="portal-poll-total">
        {total === 0 ? t('portal.poll.noVotes') : total === 1 ? t('portal.poll.oneVote') : t('portal.poll.votes', { count: total })}
      </p>
      {failed && <p className="portal-warning" role="alert">{t('portal.poll.failed')}</p>}
      {!user && (
        <div className="portal-poll-signin">
          <button type="button" className="btn btn-primary" onClick={onRegister}>{t('portal.poll.signIn')}</button>
          <small>{t('portal.poll.signInNote')}</small>
        </div>
      )}
    </div>
  )
}
