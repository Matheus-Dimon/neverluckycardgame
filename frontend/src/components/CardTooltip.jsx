import React from 'react'
import { useLanguage } from '../context/LanguageContext'
import FloatingInfo from './FloatingInfo'
import Icon, { EffectIcon } from './icons'

export default function CardTooltip({ card, anchor }) {
  const { t, tr } = useLanguage()

  return (
    <FloatingInfo anchor={anchor}>
      <strong>{tr(card.name)}</strong>
      <div className="floating-info-stats">
        <Icon name="mana" />{card.mana}
        {card.kind !== 'spell' && <>
          <Icon name={card.healValue ? 'cross' : 'sword'} />{card.healValue || card.attack}
          <Icon name="shield" />{card.defense}
        </>}
      </div>
      <div>{card.kind === 'spell' ? tr(card.type.name) : `${tr(card.type.name)} · ${t(`lanes.${card.type.lane}`).toLowerCase()}`}</div>
      {card.effects?.map((effect, index) => (
        <div key={index}><EffectIcon effect={effect.effect} /> {tr(effect.description)}</div>
      ))}
      {card.flavor && <div className="floating-info-flavor">{tr(card.flavor)}</div>}
    </FloatingInfo>
  )
}
