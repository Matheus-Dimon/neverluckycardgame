import React from 'react'
import { useLanguage } from '../context/LanguageContext'
import FloatingInfo from './FloatingInfo'

export default function CardTooltip({ card, anchor }) {
  const { t } = useLanguage()
  const attack = card.healValue ? `${card.healValue} 💚` : `${card.attack} ⚔️`

  return (
    <FloatingInfo anchor={anchor}>
      <strong>{card.name}</strong>
      <div className="floating-info-stats">{card.mana} 💎 &nbsp;{attack} &nbsp;{card.defense} 🛡️</div>
      <div>{card.type.name} · {t(`lanes.${card.type.lane}`).toLowerCase()}</div>
      {card.effects?.map((effect, index) => (
        <div key={index}>{effect.icon} {effect.description}</div>
      ))}
    </FloatingInfo>
  )
}
