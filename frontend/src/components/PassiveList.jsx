import React from 'react'
import { HERO_PASSIVE_OPTIONS } from '../utils/constants.js'
import { LUCK_PASSIVES } from '../utils/story.js'
import { useLanguage } from '../context/LanguageContext'
import useInfo from '../hooks/useInfo.js'
import FloatingInfo from './FloatingInfo'
import { AbilityIcon } from './PixelArt'

// Online the opponent's passives come from the same list as the player's
const ALL_PASSIVES = [...HERO_PASSIVE_OPTIONS.P1, ...HERO_PASSIVE_OPTIONS.P2, ...LUCK_PASSIVES]

function Passive({ skill }) {
  const { tr } = useLanguage()
  const [info, infoHandlers] = useInfo({ inert: true })

  return (
    <div className="passive-skill-item" {...infoHandlers}>
      <AbilityIcon of={skill} /> <span className="passive-skill-name">{tr(skill.name)}</span>
      {info && (
        <FloatingInfo anchor={info}>
          <strong>{tr(skill.name)}</strong>
          <div>{tr(skill.description)}</div>
        </FloatingInfo>
      )}
    </div>
  )
}

export default function PassiveList({ ids = [] }) {
  return (
    <div className="passive-skills-list">
      {ids.map(id => {
        const skill = ALL_PASSIVES.find(s => s.id === id)
        return skill && <Passive key={id} skill={skill} />
      })}
    </div>
  )
}
