import React, { useContext, useEffect, useState } from 'react'
import { GameContext } from '../context/GameContext'
import { useLanguage } from '../context/LanguageContext'
import Icon from '../components/icons'
import Card from '../components/Card'
import RankingTable from '../components/RankingTable'
import RivalCard from '../components/RivalCard'
import TalentTree from '../components/TalentTree'
import { CARD_OPTIONS, HERO_PASSIVE_OPTIONS, HERO_POWER_OPTIONS, heroOf } from '../utils/constants.js'
import { fullTreePoints, spent } from '../utils/talents.js'
import {
  MAX_DECK, abandonRun, finishFloor, loadAccount, loadRun, rogueRival, saveRun, setBuild, takeReward, talentPoints,
} from '../utils/rogue.js'
import '../styles/presets.css'
import '../styles/challenge.css'
import '../styles/ranking.css'
import '../styles/rogue.css'

const cardOf = (id) => CARD_OPTIONS.P1.find(c => c.id === id)

/**
 * The Dungeon (roguelike mode) between its fights: the run going on (life, deck, talents, the
 * reward of the floor just won and the next rival), or how the last one ended, and the ranking.
 */
export default function RoguePage() {
  const { dispatch } = useContext(GameContext)
  const { t, tr, place } = useLanguage()
  const [run, setRun] = useState(() => loadRun())
  const [account, setAccount] = useState(null)
  const [talentsOpen, setTalentsOpen] = useState(false)
  const [fled, setFled] = useState(false)

  useEffect(() => {
    let live = true
    const saved = loadRun()
    // A fight that began and never ended (the page closed, the menu) counts as a defeat
    const settle = saved?.fighting && !saved.over
      ? finishFloor(saved, { won: false, life: 0, rounds: 1, fullHp: 0 }).then(({ run: after }) => { if (live) { setRun(after); setFled(true) } })
      : Promise.resolve()
    settle.then(() => loadAccount()).then(mine => { if (live) setAccount(mine) })
    return () => { live = false }
  }, [])

  const begin = () => {
    if (run && !run.over && !window.confirm(t('rogue.confirmNew'))) return
    if (run && !run.over) abandonRun()
    saveRun(null)
    dispatch({ type: 'START_ROGUE', payload: { run: null } })
  }
  const fight = () => dispatch({ type: 'START_ROGUE', payload: { run } })
  const giveUp = () => {
    if (!window.confirm(t('rogue.confirmAbandon'))) return
    abandonRun().then(mine => { if (mine) setAccount(mine) })
    setRun(null)
  }
  const choose = (index) => setRun(takeReward(run, index))

  const hero = run && heroOf(run.hero)
  const points = run ? talentPoints(run.hero, run.floor) : 0
  const going = run && !run.over

  return (
    <div className="presets-page challenge-page rogue-page">
      <div className="setup-header">
        <h2><Icon name="gate" />{t('rogue.title')}</h2>
        <p className="setup-subtitle">{t('rogue.subtitle')}</p>
      </div>

      <div className="score-strip" aria-live="polite">
        <div className="panel-flat"><dt>{t('rogue.best')}</dt><dd>{account ? account.best : '…'}</dd></div>
        <div className="panel-flat"><dt>{t('ranked.position')}</dt><dd>{account?.position ? place(account.position) : '—'}</dd></div>
        <div className="panel-flat"><dt>{t('rogue.bestFloor')}</dt><dd>{account ? account.bestFloor : '…'}</dd></div>
      </div>

      {fled && <p className="score-note">{t('rogue.fled')}</p>}

      {run?.over && (
        <section className="panel rogue-summary">
          <h3>{t('rogue.overTitle')}</h3>
          <p>{t('rogue.overText', { floors: run.floor - 1, points: run.score })}</p>
          {run.offline && <p className="score-note">{t('rogue.offline')}</p>}
        </section>
      )}

      {!going && !run?.over && <p className="score-note rogue-rules">{t('rogue.rules')}</p>}

      {going && (
        <>
          <section className="panel rogue-run">
            <div className="rogue-stats">
              <span><Icon name="gate" /> {t('rogue.floor', { floor: run.floor })}</span>
              <span><Icon name="heart" /> {run.wounds > 0 ? t('rogue.wounds', { hp: run.wounds }) : t('rogue.healthy')}</span>
              {run.bonusHp > 0 && <span><Icon name="shield" /> {t('rogue.vigor', { hp: run.bonusHp })}</span>}
              <span><Icon name="cards" /> {t('rogue.deck', { count: run.deck.length, max: MAX_DECK })}</span>
              <span><Icon name="coins" /> {t('rogue.runScore', { points: run.score })}</span>
            </div>
            <p className="rogue-build">
              <strong>{tr(hero?.name || '')}</strong>
              {' · '}{run.powers.map(id => tr(HERO_POWER_OPTIONS.P1.find(p => p.id === id)?.name || id)).join(', ')}
              {' · '}{run.passives.map(id => tr(HERO_PASSIVE_OPTIONS.P1.find(p => p.id === id)?.name || id)).join(', ')}
            </p>
            <button type="button" className="btn" onClick={() => setTalentsOpen(true)}>
              <Icon name="star" /> {t('rogue.talents', { spent: spent(run.hero, run.build), total: points, full: fullTreePoints(run.hero) })}
            </button>
            {run.offline && <p className="score-note">{t('rogue.offline')}</p>}
          </section>

          {run.reward && (
            <section className="panel rogue-rewards" aria-label={t('rogue.rewardTitle')}>
              <h3>{t('rogue.rewardTitle')}</h3>
              <div className="rogue-offers">
                {run.reward.map((offer, i) => (
                  <button key={i} type="button" className="rogue-offer panel-flat" onClick={() => choose(i)}>
                    {offer.type === 'card' && cardOf(offer.card) && (
                      <>
                        <span className="rogue-offer-card"><Card card={{ ...cardOf(offer.card), id: `${offer.card}_offer${i}` }} inert /></span>
                        <small>{t('rogue.takeCard')}</small>
                      </>
                    )}
                    {offer.type === 'rest' && (<><Icon name="heart" /><strong>{t('rogue.rest')}</strong><small>{t('rogue.restText')}</small></>)}
                    {offer.type === 'vigor' && (<><Icon name="shield" /><strong>{t('rogue.vigorTitle')}</strong><small>{t('rogue.vigorText', { hp: offer.amount })}</small></>)}
                  </button>
                ))}
              </div>
            </section>
          )}

          <RivalCard rival={rogueRival(run.floor)} badge={t('rogue.floor', { floor: run.floor })} />
        </>
      )}

      {account && (
        <RankingTable
          title={t('rogue.ranking')}
          rows={account.ranking.slice(0, 10).map(({ username, score, floor, hero: who }) => ({
            username, points: score, detail: `${t('rogue.floors', { floors: floor })} · ${tr(heroOf(who)?.name || who)}`,
          }))}
        />
      )}

      <div className="setup-footer">
        <button className="btn" data-sfx="back" aria-label={t('turn.back')} onClick={() => dispatch({ type: 'GO_TO_START_MENU' })}>
          <Icon name="back" /><span className="back-label">{t('turn.back')}</span>
        </button>
        {going && <button className="btn" onClick={giveUp}>{t('rogue.abandon')}</button>}
        {!going && <button className="btn btn-primary" onClick={begin}><Icon name="gate" /> {t('rogue.newRun')}</button>}
        {going && (
          <button className="btn btn-primary" disabled={!!run.reward} title={run.reward ? t('rogue.chooseFirst') : undefined} onClick={fight}>
            <Icon name="swords" /> {t('rogue.descend')}
          </button>
        )}
      </div>

      {talentsOpen && going && (
        <TalentTree
          heroId={run.hero}
          build={run.build}
          points={points}
          onChange={build => setRun(setBuild(run, build))}
          onClose={() => setTalentsOpen(false)}
        />
      )}
    </div>
  )
}
