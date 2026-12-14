import React from 'react'
import { useLanguage } from '../context/LanguageContext'
import Icon from './icons'

/** The top of a setup step. texts: prefix of its keys in translations.js ('setup.deck', for instance). */
export default function SetupHeader({ icon, texts, count, complete = false, step, children }) {
  const { t } = useLanguage()

  return (
    <div className="setup-header">
      <h2><Icon name={icon} />{t(`${texts}Title`)}</h2>
      <p className={`setup-subtitle ${complete ? 'deck-complete' : ''}`}>{t(`${texts}Subtitle`, { count })}</p>
      {step.online && (
        <p className="opponent-status">
          <Icon name={step.opponentConfirmed ? 'check' : 'hourglass'} /> {t(`${texts}${step.opponentConfirmed ? 'Ready' : 'Choosing'}`)}
        </p>
      )}
      {children}
    </div>
  )
}
