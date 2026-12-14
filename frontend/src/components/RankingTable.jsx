import React from 'react'
import { useLanguage } from '../context/LanguageContext'
import Icon from './icons'

/** The best players. rows: [{ username, points, detail }], already in order. */
export default function RankingTable({ title, rows }) {
  const { t } = useLanguage()
  const me = localStorage.getItem('username')

  return (
    <section className="ranking panel">
      <h3><Icon name="medal" /> {title}</h3>
      {rows.length === 0 ? <p>{t('ranked.empty')}</p> : (
        <ol>
          {rows.map(({ username, points, detail }, i) => (
            <li key={username} className={`record ${username === me ? 'is-me' : ''}`}>
              <span className="ranking-place">{i < 3 ? <Icon name="medal" /> : `${i + 1}º`}</span>
              <strong>{username}</strong>
              <span className="ranking-detail">{detail}</span>
              <span className="ranking-points">{points}</span>
            </li>
          ))}
        </ol>
      )}
    </section>
  )
}
