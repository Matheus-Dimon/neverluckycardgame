import React from 'react'
import { useLanguage } from '../context/LanguageContext'
import { MAX_SKILL } from '../utils/challenge'
import Icon from './icons'
import { AbilityIcon, Portrait } from './PixelArt'
import '../styles/challenge.css'

/** Everything there is to know about a rival before facing it. badge: what goes above its name. */
export default function RivalCard({ rival, badge }) {
  const { t, tr } = useLanguage()

  return (
    <section className="rival panel" aria-label={tr(rival.name)}>
      <div className="rival-portrait">
        <span className="rival-level">{badge}</span>
        <Portrait who={rival.portrait} mood="smug" />
        <h3>{tr(rival.name)}</h3>
        <dl>
          <div className="record"><dt>{t('challenge.life')}</dt><dd><Icon name="heart" /> {rival.hp}</dd></div>
          <div className="record"><dt>{t('challenge.mana')}</dt><dd><Icon name="mana" /> {rival.mana}</dd></div>
          <div className="record">
            <dt>{t('challenge.growth')}</dt>
            <dd><Icon name="mana" /> +{rival.growth} <small>{t('challenge.upTo', { max: rival.maxMana })}</small></dd>
          </div>
          <div className="record">
            <dt>{t('challenge.deck')}</dt>
            <dd><Icon name="cards" /> {rival.deck.length} <small>{t('challenge.draw', { count: rival.draw })}</small></dd>
          </div>
          {rival.talents && (
            <div className="record">
              <dt>{t('challenge.talents')}</dt>
              <dd>
                {!!rival.talents.unitAtk && <><Icon name="sword" /> +{rival.talents.unitAtk} </>}
                {!!rival.talents.powerDamage && <><Icon name="fist" /> +{rival.talents.powerDamage} </>}
                <small>{t('challenge.talentsNote')}</small>
              </dd>
            </div>
          )}
          {!!rival.attackCut && (
            <div className="record">
              <dt>{t('challenge.attackCut')}</dt>
              <dd><Icon name="sword" /> {rival.attackCut > 0 ? <>−{rival.attackCut} <small>{t('challenge.attackCutNote')}</small></> : `+${-rival.attackCut}`}</dd>
            </div>
          )}
          {rival.unitLife > 0 && (
            <div className="record"><dt>{t('challenge.unitLife')}</dt><dd><Icon name="ward" /> +{rival.unitLife}</dd></div>
          )}
          <div className="record">
            <dt>{t('challenge.skill')}</dt>
            <dd aria-label={`${rival.skill + 1}/${MAX_SKILL + 1}`}>
              {Array.from({ length: MAX_SKILL + 1 }, (_, i) => <Icon key={i} name="skull" className={i > rival.skill ? 'off' : ''} />)}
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
              <div><strong>{tr(power.name)}</strong> <em>{power.cost} <Icon name="mana" /></em><br />{tr(power.description)}</div>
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
                  <div><strong>{tr(passive.name)}</strong><br />{tr(passive.description)}</div>
                </li>
              ))}
            </ul>
          </>
        )}
      </div>
    </section>
  )
}
