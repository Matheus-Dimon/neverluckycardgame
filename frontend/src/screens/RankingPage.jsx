import React, { useContext, useEffect, useState } from 'react'
import { GameContext } from '../context/GameContext'
import { useLanguage } from '../context/LanguageContext'
import ErrorNote from '../components/ErrorNote'
import Icon from '../components/icons'
import RankingTable from '../components/RankingTable'
import { progressAPI } from '../utils/api'
import { rankOf, stepOf } from '../utils/ranks'
import '../styles/presets.css'
import '../styles/ranking.css'

const MODES = ['challenge', 'ranked']

/** The best players of the Challenge and of the ranked queue: side by side, or one at a time on a phone. */
export default function RankingPage() {
  const { dispatch } = useContext(GameContext)
  const { t, place } = useLanguage()
  const [mode, setMode] = useState('challenge')
  // Each one is the account's progress in that mode, which brings the best players along
  const [progress, setProgress] = useState({})
  const [failed, setFailed] = useState(false)

  const load = () => {
    setFailed(false)
    MODES.forEach(name => progressAPI[name]().then(
      mine => setProgress(all => ({ ...all, [name]: mine })),
      error => {
        console.error('Ranking not loaded:', name, error)
        setFailed(true)
      }
    ))
  }
  useEffect(load, [])

  const { challenge, ranked } = progress
  const tables = {
    challenge: challenge && {
      icon: 'skull',
      detailLabel: t('leaderboard.level'),
      position: challenge.position,
      points: challenge.score,
      rows: challenge.ranking.map(({ username, score, level }) => ({ username, points: score, detail: level })),
    },
    ranked: ranked && {
      icon: 'swords',
      detailLabel: t('leaderboard.record'),
      position: ranked.position,
      points: ranked.points,
      rows: ranked.ranking.map(({ username, points, wins: won, losses: lost }) => ({
        username, points, detail: <><Icon name={rankOf(points).icon} /> {stepOf(points).name} · {t('ranked.record', { won, lost })}</>
      })),
    },
  }

  return (
    <div className="presets-page ranking-page">
      <div className="setup-header">
        <h2><Icon name="crown" />{t('leaderboard.title')}</h2>
        <p className="setup-subtitle">{t('leaderboard.subtitle')}</p>
      </div>

      {failed && (
        <ErrorNote action={<button className="btn btn-small" onClick={load}>{t('common.retry')}</button>}>
          {t('ranked.offline')}
        </ErrorNote>
      )}

      <div className="ranking-modes">
        {MODES.map(name => (
          <button key={name} type="button" className={`btn btn-small ${name === mode ? 'btn-primary' : ''}`} aria-pressed={name === mode} data-sfx="page" onClick={() => setMode(name)}>
            {t(`leaderboard.${name}`)}
          </button>
        ))}
      </div>

      <div className="ranking-tables" data-mode={mode}>
        {MODES.map(name => {
          const table = tables[name]
          return (
            <div key={name} data-table={name}>
              {table ? (
                <RankingTable title={t(`leaderboard.${name}`)} icon={table.icon} rows={table.rows} detailLabel={table.detailLabel}>
                  <p>{table.position
                    ? t('leaderboard.mine', { place: place(table.position), points: table.points })
                    : t('leaderboard.unplaced')}</p>
                </RankingTable>
              ) : !failed && <p className="presets-status">{t('leaderboard.loading')}</p>}
            </div>
          )
        })}
      </div>

      <div className="presets-back">
        <button className="btn" data-sfx="back" onClick={() => dispatch({ type: 'GO_TO_START_MENU' })}><Icon name="back" /> {t('common.back')}</button>
      </div>
    </div>
  )
}
