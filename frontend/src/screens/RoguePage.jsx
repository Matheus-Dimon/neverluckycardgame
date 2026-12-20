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
  FORGE, MAX_DECK, abandonRun, finishFloor, forgeable, forgedCard, loadAccount, loadRun, rogueRival, saveRun, setBuild, takeBoon,
  takeSpoil, talentPoints,
} from '../utils/rogue.js'
import { boonCount, boonOf } from '../utils/boons.js'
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
  const [picking, setPicking] = useState(null) // the spoil whose card is being chosen: { index, type }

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
  const choose = (index, card) => {
    const { type } = run.reward.spoils[index]
    if (!card && (type === 'forge' || type === 'purge')) return setPicking({ index, type })
    setRun(takeSpoil(run, index, card))
    setPicking(null)
  }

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

          {run.boons.length > 0 && (
            <section className="panel rogue-boons" aria-label={t('rogue.boons')}>
              <h3>{t('rogue.boons')}</h3>
              <ul>
                {[...new Set(run.boons)].map(boonOf).filter(Boolean).map(boon => (
                  <li key={boon.id} className={`rogue-boon is-${boon.kind}`}>
                    <Icon name={boon.icon} />
                    <span><strong>{tr(boon.name)}{boonCount(run.boons, boon.id) > 1 && ` ×${boonCount(run.boons, boon.id)}`}</strong><small>{tr(boon.text)}</small></span>
                  </li>
                ))}
              </ul>
            </section>
          )}

          {run.reward?.boons && (
            <section className="panel rogue-rewards" aria-label={t('rogue.boonTitle')}>
              <h3>{t(run.reward.boons.some(id => boonOf(id)?.kind === 'relic') ? 'rogue.relicTitle' : 'rogue.boonTitle')}<small>{t('rogue.step', { step: 1 })}</small></h3>
              <div className="rogue-offers">
                {run.reward.boons.map(boonOf).filter(Boolean).map(boon => (
                  <button key={boon.id} type="button" data-sfx={boon.kind === 'relic' ? 'reward' : 'equip'} className={`rogue-offer panel-flat is-${boon.kind}`} onClick={() => setRun(takeBoon(run, boon.id))}>
                    <em>{t(`rogue.kinds.${boon.kind}`)}</em>
                    <Icon name={boon.icon} />
                    <strong>{tr(boon.name)}</strong>
                    <small>{tr(boon.text)}</small>
                    {boon.max > 1 && <small className="rogue-taken">{t('rogue.taken', { count: boonCount(run.boons, boon.id), max: boon.max })}</small>}
                  </button>
                ))}
              </div>
            </section>
          )}

          {run.reward && !run.reward.boons && !picking && (
            <section className="panel rogue-rewards" aria-label={t('rogue.spoilTitle')}>
              <h3>{t('rogue.spoilTitle')}<small>{t('rogue.step', { step: 2 })}</small></h3>
              <div className="rogue-offers">
                {run.reward.spoils.map((offer, i) => (
                  <button key={i} type="button" className="rogue-offer panel-flat" onClick={() => choose(i)}>
                    {offer.type === 'card' && cardOf(offer.card) && (
                      <>
                        <span className="rogue-offer-card"><Card card={{ ...forgedCard(cardOf(offer.card), run.forged), id: `${offer.card}_offer${i}` }} inert /></span>
                        <small>{t('rogue.takeCard')}</small>
                      </>
                    )}
                    {offer.type === 'forge' && (<><Icon name="sword" /><strong>{t('rogue.forge')}</strong><small>{t('rogue.forgeText', { n: FORGE })}</small></>)}
                    {offer.type === 'purge' && (<><Icon name="flame" /><strong>{t('rogue.purge')}</strong><small>{t('rogue.purgeText')}</small></>)}
                    {offer.type === 'rest' && (<><Icon name="heart" /><strong>{t('rogue.rest')}</strong><small>{t('rogue.restText')}</small></>)}
                  </button>
                ))}
              </div>
            </section>
          )}

          {run.reward && picking && (
            <section className="panel rogue-rewards" aria-label={t(picking.type === 'forge' ? 'rogue.pickForge' : 'rogue.pickPurge')}>
              <h3>{t(picking.type === 'forge' ? 'rogue.pickForge' : 'rogue.pickPurge')}</h3>
              <div className="rogue-offers rogue-picker">
                {(picking.type === 'forge' ? forgeable(run) : [...new Set(run.deck)]).map(id => (
                  <button key={id} type="button" className="rogue-offer panel-flat" onClick={() => choose(picking.index, id)}>
                    <span className="rogue-offer-card"><Card card={{ ...forgedCard(cardOf(id), run.forged), id: `${id}_pick` }} inert /></span>
                    {run.forged[id] > 0 && <small className="rogue-taken">{t('rogue.forged', { n: run.forged[id] * FORGE })}</small>}
                  </button>
                ))}
              </div>
              <button type="button" className="btn" onClick={() => setPicking(null)}><Icon name="back" /> {t('rogue.pickBack')}</button>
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
