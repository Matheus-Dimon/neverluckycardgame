import React from 'react'
import { useLanguage } from '../context/LanguageContext'
import FloatingInfo from './FloatingInfo'
import Icon from './icons'

export default function HeroPowerTooltip({ power, anchor }) {
  const { t } = useLanguage()

  return (
    <FloatingInfo anchor={anchor}>
      <strong>{power.name}</strong>
      <div className="floating-info-stats"><Icon name="mana" />{power.cost}</div>
      <div>{power.description}</div>
      {power.requiresTarget && <em>{t('gameUI.needsTarget')}</em>}
    </FloatingInfo>
  )
}
