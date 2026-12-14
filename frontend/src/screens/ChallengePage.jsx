import React, { useContext, useState } from 'react'
import { GameContext } from '../context/GameContext'
import { useLanguage } from '../context/LanguageContext'
import { MAX_SKILL, loadProgress, restartProgress, rivalOf } from '../utils/challenge'
import '../styles/presets.css'
import '../styles/challenge.css'

/** Between the matches of the Challenge mode: who comes next. */
export default function ChallengePage() {
  const { state, dispatch } = useContext(GameContext)
  const { t } = useLanguage()
  const [{ level, best }, setProgress] = useState(loadProgress)
  const rival = rivalOf(level)
  const hasLoadout = state.selectedHeroPowers.length === 2

  const start = (newLoadout) => dispatch({ type: 'START_CHALLENGE', payload: { level, newLoadout } })
  const restart = () => {
    if (window.confirm(t('challenge.confirmRestart'))) setProgress(restartProgress())
  }

  return (
    <div className="presets-page challenge-page">
      <div className="setup-header">
        <h2><span className="emoji">🔥</span> {t('challenge.title')}</h2>
        <p className="setup-subtitle">{t('challenge.subtitle')}</p>
      </div>

      <section className="rival" aria-label={rival.name}>
        <div className="rival-portrait">
          <span className="rival-level">{t('challenge.level', { level })}</span>
          <span className="rival-icon" aria-hidden="true">{rival.icon}</span>
          <h3>{rival.name}</h3>
          <dl>
            <div><dt>{t('challenge.life')}</dt><dd>❤️ {rival.hp}</dd></div>
            <div><dt>{t('challenge.mana')}</dt><dd>💎 {rival.mana}</dd></div>
            <div>
              <dt>{t('challenge.growth')}</dt>
              <dd>💎 +{rival.growth} <small>{t('challenge.upTo', { max: rival.maxMana })}</small></dd>
            </div>
            <div>
              <dt>{t('challenge.skill')}</dt>
              <dd aria-label={`${rival.skill + 1}/${MAX_SKILL + 1}`}>
                {'🧠'.repeat(rival.skill + 1)}<span>{'🧠'.repeat(MAX_SKILL - rival.skill)}</span>
              </dd>
            </div>
          </dl>
        </div>

        <div className="rival-abilities">
          <h4>{t('challenge.powers')}</h4>
          <ul>
            {rival.powers.map(power => (
              <li key={power.id}>
                <span>{power.icon}</span>
                <div><strong>{power.name}</strong> <em>{power.cost} 💎</em><br />{power.description}</div>
              </li>
            ))}
          </ul>
          <h4>{t('challenge.passives')} ({rival.passives.length})</h4>
          <ul className="rival-passives">
            {rival.passives.map(passive => (
              <li key={passive.id}>
                <span>{passive.icon}</span>
                <div><strong>{passive.name}</strong><br />{passive.description}</div>
              </li>
            ))}
          </ul>
        </div>
      </section>

      <p className="challenge-best">
        {t('challenge.best', { level: best })}
        {level > 1 && (
          <button type="button" className="link-button" onClick={restart}>{t('challenge.restart')}</button>
        )}
      </p>

      <div className="setup-footer">
        <button className="btn" aria-label={t('turn.back')} onClick={() => dispatch({ type: 'GO_TO_START_MENU' })}>
          ← <span className="back-label">{t('turn.back')}</span>
        </button>
        {hasLoadout && <button className="btn" onClick={() => start(true)}>{t('challenge.changeDeck')}</button>}
        <button className="btn btn-primary" onClick={() => start(false)}>⚔ {t('challenge.face')}</button>
      </div>
    </div>
  )
}
