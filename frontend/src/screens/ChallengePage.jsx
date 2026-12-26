import React, { useContext, useEffect, useState } from 'react'
import { CHOSEN_POWERS } from '../utils/constants.js'
import { GameContext } from '../context/GameContext'
import { useLanguage } from '../context/LanguageContext'
import Icon from '../components/icons'
import RankingTable from '../components/RankingTable'
import RivalCard from '../components/RivalCard'
import { rivalOf } from '../utils/challenge'
import { loadChallenge, localChallenge, restartChallenge } from '../utils/progress'
import '../styles/presets.css'
import '../styles/challenge.css'
import '../styles/ranking.css'

/** Between the matches of the Challenge mode: who comes next and how many points it is worth. */
export default function ChallengePage() {
  const { state, dispatch } = useContext(GameContext)
  const { t, place } = useLanguage()
  // What this device remembers is enough to play; the account's situation brings the points
  const [{ level, best }, setLocal] = useState(localChallenge)
  const [account, setAccount] = useState(null)
  const [failed, setFailed] = useState(null) // the text that says why the account did not answer
  const here = account?.level === level ? account : null // what the account says of this level
  const hasLoadout = state.selectedHeroPowers.length === CHOSEN_POWERS

  const show = (request) => {
    let current = true
    setFailed(null)
    setLocal(localChallenge())
    request.then(
      mine => { if (current) { setAccount(mine); setLocal(localChallenge()) } },
      ({ status }) => { if (current) setFailed(status === 429 ? 'challenge.tooSoon' : 'challenge.offline') }
    )
    return () => { current = false }
  }
  useEffect(() => show(loadChallenge()), [])

  const start = (newLoadout) => dispatch({ type: 'START_CHALLENGE', payload: { level, newLoadout } })
  const restart = () => {
    if (window.confirm(t('challenge.confirmRestart'))) show(restartChallenge())
  }

  return (
    <div className="presets-page challenge-page">
      <div className="setup-header">
        <h2><Icon name="skull" />{t('challenge.title')}</h2>
        <p className="setup-subtitle">{t('challenge.subtitle')}</p>
      </div>

      <div className="score-strip" aria-live="polite">
        <div className="panel-flat"><dt>{t('challenge.score')}</dt><dd>{account ? `${account.score}` : '…'}</dd></div>
        <div className="panel-flat"><dt>{t('ranked.position')}</dt><dd>{account?.position ? place(account.position) : '—'}</dd></div>
        <div className="panel-flat">
          <dt>{t('challenge.worth')}</dt>
          <dd>{here ? t('challenge.upToPoints', { points: here.worth }) : '…'}</dd>
        </div>
      </div>
      {here?.defeats > 0 && (
        <p className="score-note">{t('challenge.penalty', { percent: Math.min(50, here.defeats * 10), count: here.defeats })}</p>
      )}
      {failed && <p className="score-note">{t(failed)}</p>}

      <RivalCard rival={rivalOf(level)} badge={t('challenge.level', { level })} />

      <p className="challenge-best">
        {t('challenge.best', { level: best })}
        {level > 1 && (
          <button type="button" className="link-button" onClick={restart}>{t('challenge.restart')}</button>
        )}
      </p>
      <p className="score-note">{t('challenge.rules')}</p>

      {account && (
        <RankingTable
          title={t('challenge.ranking')}
          rows={account.ranking.slice(0, 10).map(({ username, score, level: reached }) => ({
            username, points: score, detail: t('challenge.level', { level: reached })
          }))}
        />
      )}

      <div className="setup-footer">
        <button className="btn" data-sfx="back" aria-label={t('turn.back')} onClick={() => dispatch({ type: 'GO_TO_START_MENU' })}>
          <Icon name="back" /><span className="back-label">{t('turn.back')}</span>
        </button>
        {hasLoadout && <button className="btn" onClick={() => start(true)}>{t('challenge.changeDeck')}</button>}
        <button className="btn btn-primary" onClick={() => start(false)}><Icon name="swords" /> {t('challenge.face')}</button>
      </div>
    </div>
  )
}
