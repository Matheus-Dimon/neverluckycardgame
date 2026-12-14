import React from 'react'
import { useLanguage } from '../context/LanguageContext'
import { MAX_SKILL } from '../utils/challenge'
import { AbilityIcon, Portrait } from './PixelArt'
import '../styles/challenge.css'

/** Everything there is to know about a rival before facing it. badge: what goes above its name. */
export default function RivalCard({ rival, badge }) {
  const { t } = useLanguage()

  return (
    <section className="rival" aria-label={rival.name}>
      <div className="rival-portrait">
        <span className="rival-level">{badge}</span>
        <Portrait who={rival.portrait} mood="smug" />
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
              <span><AbilityIcon of={power} /></span>
              <div><strong>{power.name}</strong> <em>{power.cost} 💎</em><br />{power.description}</div>
            </li>
          ))}
        </ul>
        {rival.passives.length > 0 && (
          <>
            <h4>{t('challenge.passives')} ({rival.passives.length})</h4>
            <ul className="rival-passives">
              {rival.passives.map(passive => (
                <li key={passive.id}>
                  <span><AbilityIcon of={passive} /></span>
                  <div><strong>{passive.name}</strong><br />{passive.description}</div>
                </li>
              ))}
            </ul>
          </>
        )}
      </div>
    </section>
  )
}
