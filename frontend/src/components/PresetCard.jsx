import React from 'react'
import { CARD_OPTIONS, HERO_PASSIVE_OPTIONS, HERO_POWER_OPTIONS } from '../utils/constants.js'
import Icon from './icons'
import '../styles/presets.css'

const find = (options, ids) => ids.map(id => options.find(o => o.id === id)).filter(Boolean)

/** A saved setup (or an empty slot). `children` are the actions available for it. */
export default function PresetCard({ slot, preset, children }) {
  if (!preset) {
    return (
      <div className="preset-card panel empty">
        <div className="preset-slot">Espaço {slot}</div>
        <div className="preset-empty">Vazio</div>
        <div className="preset-actions">{children}</div>
      </div>
    )
  }

  const passives = find(HERO_PASSIVE_OPTIONS.P1, preset.passiveSkills)
  const powers = find(HERO_POWER_OPTIONS.P1, preset.heroPowers)
  const cards = find(CARD_OPTIONS.P1, preset.deckCards)
  const averageMana = cards.reduce((sum, c) => sum + c.mana, 0) / (cards.length || 1)

  return (
    <div className="preset-card panel">
      <div className="preset-slot">Espaço {slot}</div>
      <h3 className="preset-name">{preset.name}</h3>
      <div className="preset-actions">{children}</div>

      <div className="preset-section">Passivas</div>
      <ul className="preset-list">
        {passives.map(p => <li key={p.id} title={p.description}><Icon name={p.icon} /> {p.name}</li>)}
      </ul>

      <div className="preset-section">Poderes de herói</div>
      <ul className="preset-list">
        {powers.map(p => <li key={p.id} title={p.description}><Icon name={p.icon} /> {p.name}</li>)}
      </ul>

      <div className="preset-section">Deck · custo médio {averageMana.toFixed(1)} <Icon name="mana" /></div>
      <ol className="preset-deck" title="Na ordem em que as cartas serão compradas">
        {cards.map((c, i) => <li key={i}><span>{c.mana}</span> {c.name}</li>)}
      </ol>
    </div>
  )
}
