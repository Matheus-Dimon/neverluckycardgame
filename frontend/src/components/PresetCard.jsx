import React, { useEffect } from 'react'
import { CARD_OPTIONS, HERO_PASSIVE_OPTIONS, HERO_POWER_OPTIONS, heroOf } from '../utils/constants.js'
import { useLanguage } from '../context/LanguageContext'
import Icon from './icons'
import ItemName from './ItemName'
import { cosmetics, itemOf, useCosmetics } from '../utils/cosmetics.js'
import { lookItems, lookPlaces } from '../utils/deckLook.js'
import { AbilityIcon, Portrait } from './PixelArt'
import '../styles/presets.css'

const find = (options, ids) => ids.map(id => options.find(o => o.id === id)).filter(Boolean)

/** A saved setup (or an empty slot). `children` are the actions available for it. */
export default function PresetCard({ slot, preset, children }) {
  const { t, tr } = useLanguage()
  const { catalog } = useCosmetics()
  useEffect(() => { cosmetics.loadCatalog().catch(() => {}) }, [])

  if (!preset) {
    return (
      <div className="preset-card panel empty">
        <div className="preset-slot">{t('presets.slot', { slot })}</div>
        <div className="preset-empty">{t('presets.empty')}</div>
        <div className="preset-actions">{children}</div>
      </div>
    )
  }

  const hero = heroOf(preset.hero)
  const passives = find(HERO_PASSIVE_OPTIONS.P1, preset.passiveSkills)
  const powers = find(HERO_POWER_OPTIONS.P1, preset.heroPowers)
  const cards = find(CARD_OPTIONS.P1, preset.deckCards)
  const averageMana = cards.reduce((sum, c) => sum + c.mana, 0) / (cards.length || 1)

  return (
    <div className="preset-card panel">
      <div className="preset-slot">{t('presets.slot', { slot })}</div>
      <h3 className="preset-name">{preset.name}</h3>
      <div className="preset-actions">{children}</div>

      {hero && (
        <div className="preset-hero">
          <Portrait who={hero.portrait} face />
          <div>
            <div className="preset-section">{t('presets.hero')} · {tr(hero.className)}</div>
            {tr(hero.name)}
            <div title={tr(hero.power.description)}><AbilityIcon of={hero.power} /> {tr(hero.power.name)}</div>
          </div>
        </div>
      )}

      <div className="preset-section">{t('presets.passives')}</div>
      <ul className="preset-list">
        {passives.map(p => <li key={p.id} title={tr(p.description)}><Icon name={p.icon} /> {tr(p.name)}</li>)}
      </ul>

      <div className="preset-section">{t('presets.powers')}</div>
      <ul className="preset-list">
        {powers.map(p => <li key={p.id} title={tr(p.description)}><AbilityIcon of={p} /> {tr(p.name)}</li>)}
      </ul>

      <div className="preset-section">{t('presets.look')}</div>
      {(() => {
        const items = lookItems(preset.looks)
        const worn = lookPlaces(preset.hero).map(place => itemOf(catalog, items[place])).filter(Boolean)
        return worn.length
          ? <ul className="preset-list preset-look">{worn.map(item => <li key={item.id}><Icon name="star" /> <ItemName item={item} /></li>)}</ul>
          : <p className="preset-look-none">{t(preset.looks ? 'presets.lookDefault' : 'presets.lookNone')}</p>
      })()}

      <div className="preset-section">{t('presets.deck')} · {t('presets.average', { mana: averageMana.toFixed(1) })} <Icon name="mana" /></div>
      <ol className="preset-deck" title={t('presets.order')}>
        {cards.map((c, i) => <li key={i}><span>{c.mana}</span> {tr(c.name)}</li>)}
      </ol>
    </div>
  )
}
