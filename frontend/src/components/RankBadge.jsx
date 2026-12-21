import React from 'react'
import { useLanguage } from '../context/LanguageContext'
import { DIVISIONS, stepAfter, stepOf } from '../utils/ranks'
import Icon from './icons'
import '../styles/ranking.css'

/** The rank and division that go with these points and how far the next one is. */
export default function RankBadge({ points }) {
  const { t } = useLanguage()
  const step = stepOf(points)
  const { rank, division } = step
  const next = stepAfter(step)
  const progress = next ? (points - step.from) / (next.from - step.from) : 1

  return (
    <div className={`rank-badge panel rank-${rank.id}`}>
      <span className="rank-crest"><Icon name={rank.icon} /></span>
      <strong>{step.name}</strong>
      {division && (
        <span className="rank-pips" aria-hidden="true">
          {Array.from({ length: DIVISIONS }, (_, i) => <i key={i} className={i <= DIVISIONS - division ? 'on' : ''} />)}
        </span>
      )}
      <span className="rank-points">{t('ranked.points', { points })}</span>
      <div className="bar"><i style={{ width: `${Math.round(progress * 100)}%` }} /></div>
      <small>{next ? t('ranked.toNext', { points: Math.ceil(next.from - points), name: next.name }) : t('ranked.top')}</small>
    </div>
  )
}
