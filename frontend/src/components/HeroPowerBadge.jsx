import React from 'react'
import { useLanguage } from '../context/LanguageContext'
import useInfo from '../hooks/useInfo.js'
import HeroPowerTooltip from './HeroPowerTooltip'
import Icon from './icons'
import { AbilityIcon } from './PixelArt'

function HeroPower({ power, used, disabled, onClick }) {
  const { t, tr } = useLanguage()
  const [info, infoHandlers] = useInfo({ inert: disabled || !onClick })

  return (
    <div
      className={`hero-power ${disabled || !onClick ? 'disabled' : ''} ${used ? 'used' : ''}`}
      onClick={() => { if (!disabled) onClick?.(power.id) }}
      {...infoHandlers}
    >
      {info && <HeroPowerTooltip power={power} anchor={info} />}
      <div className="hero-power-icon">
        <AbilityIcon of={power} />
      </div>
      <div className="hero-power-info">
        <div className="hero-power-name">{tr(power.name)}</div>
        <div className="hero-power-cost">{used ? t('gameUI.powerUsed') : <>{power.cost}<Icon name="mana" /></>}</div>
      </div>
    </div>
  )
}

export default function HeroPowerBadge({ powers = [], onClick, disabledProps = {} }) {
  const [recentlyClicked, setRecentlyClicked] = React.useState(false)

  if (!powers || powers.length === 0) return null

  const { disabled = false, mana = 0, usedHeroPowers = [], blocked } = disabledProps
  const use = onClick && ((powerId) => {
    setRecentlyClicked(true)
    onClick(powerId)
    setTimeout(() => setRecentlyClicked(false), 100) // Reset after a short delay
  })

  return (
    <div className={`hero-powers-container ${powers.length > 2 ? 'many' : ''}`}>
      {powers.map((power, idx) => {
        const used = usedHeroPowers.includes(power.id)
        return (
          <HeroPower
            key={power.id || idx}
            power={power}
            used={used}
            disabled={disabled || power.cost > mana || used || recentlyClicked || !!blocked?.(power)}
            onClick={use}
          />
        )
      })}
    </div>
  )
}
