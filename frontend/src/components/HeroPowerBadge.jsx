import React from 'react'
import { useLanguage } from '../context/LanguageContext'
import useInfo from '../hooks/useInfo.js'
import HeroPowerTooltip from './HeroPowerTooltip'
import { AbilityIcon } from './PixelArt'

function HeroPower({ power, used, disabled, onClick }) {
  const { t } = useLanguage()
  const [info, infoHandlers] = useInfo({ inert: disabled || !onClick })

  return (
    <div
      className={`hero-power ${disabled ? 'disabled' : ''} ${used ? 'used' : ''}`}
      onClick={() => { if (!disabled) onClick?.(power.id) }}
      style={{ cursor: disabled || !onClick ? 'not-allowed' : 'pointer' }}
      {...infoHandlers}
    >
      {info && <HeroPowerTooltip power={power} anchor={info} />}
      <div className="hero-power-icon">
        <span className="power-emoji"><AbilityIcon of={power} /></span>
      </div>
      <div className="hero-power-info">
        <div className="hero-power-name">{power.name}</div>
        <div className="hero-power-cost">{used ? t('gameUI.powerUsed') : `${power.cost} 💎`}</div>
      </div>
    </div>
  )
}

export default function HeroPowerBadge({ powers = [], onClick, disabledProps = {} }) {
  const [recentlyClicked, setRecentlyClicked] = React.useState(false)

  if (!powers || powers.length === 0) return null

  const { disabled = false, mana = 0, usedHeroPowers = [] } = disabledProps
  const use = onClick && ((powerId) => {
    setRecentlyClicked(true)
    onClick(powerId)
    setTimeout(() => setRecentlyClicked(false), 100) // Reset after a short delay
  })

  return (
    <div className="hero-powers-container">
      {powers.map((power, idx) => {
        const used = usedHeroPowers.includes(power.id)
        return (
          <HeroPower
            key={power.id || idx}
            power={power}
            used={used}
            disabled={disabled || power.cost > mana || used || recentlyClicked}
            onClick={use}
          />
        )
      })}
    </div>
  )
}
