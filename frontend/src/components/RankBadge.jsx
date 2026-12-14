import React from 'react'
import { useLanguage } from '../context/LanguageContext'
import { rankAfter, rankOf } from '../utils/ranks'
import Icon from './icons'
import '../styles/ranking.css'

/** The rank that goes with these points and how far the next one is. */
export default function RankBadge({ points }) {
  const { t } = useLanguage()
  const rank = rankOf(points)
  const next = rankAfter(rank)
  const progress = next ? (points - rank.from) / (next.from - rank.from) : 1

  return (
    <div className={`rank-badge panel rank-${rank.id}`}>
      <span className="rank-crest"><Icon name={rank.icon} /></span>
      <strong>{rank.name}</strong>
      <span className="rank-points">{t('ranked.points', { points })}</span>
      <div className="bar"><i style={{ width: `${Math.round(progress * 100)}%` }} /></div>
      <small>{next ? t('ranked.toNext', { points: next.from - points, name: next.name }) : t('ranked.top')}</small>
    </div>
  )
}
