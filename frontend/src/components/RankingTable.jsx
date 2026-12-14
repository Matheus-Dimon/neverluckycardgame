import React from 'react'
import { useLanguage } from '../context/LanguageContext'
import Icon from './icons'

/**
 * The best players. rows: [{ username, points, detail }], already in order.
 * detailLabel: what the detail is; with it the columns are named. children: what goes below them.
 */
export default function RankingTable({ title, icon = 'medal', rows, detailLabel, children }) {
  const { t, place } = useLanguage()
  const me = localStorage.getItem('username')

  return (
    <section className="ranking panel">
      <h3><Icon name={icon} /> {title}</h3>
      {detailLabel && rows.length > 0 && (
        <div className="ranking-head" aria-hidden="true">
          <span>{t('leaderboard.player')}</span><span>{detailLabel}</span><span>{t('leaderboard.points')}</span>
        </div>
      )}
      {rows.length === 0 ? <p>{t('ranked.empty')}</p> : (
        <ol>
          {rows.map(({ username, points, detail }, i) => (
            <li key={username} className={`record ${username === me ? 'is-me' : ''}`}>
              <span className="ranking-place">{i < 3 ? <Icon name="medal" /> : place(i + 1)}</span>
              <strong>{username}</strong>
              <span className="ranking-detail">{detail}</span>
              <span className="ranking-points">{points}</span>
            </li>
          ))}
        </ol>
      )}
      {children}
    </section>
  )
}
