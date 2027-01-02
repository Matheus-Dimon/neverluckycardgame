import React from 'react'
import { CARD_OPTIONS, HERO_PASSIVE_OPTIONS, HERO_POWER_OPTIONS, UNIT_TYPES, heroOf } from '../utils/constants.js'
import { useLanguage } from '../context/LanguageContext'
import { itemOf, useCosmetics } from '../utils/cosmetics.js'
import { lookItems, lookPlaces } from '../utils/deckLook.js'
import { averageMana, deckRuns, manaCurve, typeCounts } from '../utils/deckStats.js'
import { groupCounts } from '../utils/effectGroups.js'
import { showClassArt } from '../utils/helpers.js'
import { TREES, deckBuild, signaturePower, spentInPath } from '../utils/talents.js'
import { HeroStrip } from './CosmeticPreview.jsx'
import Icon, { EffectIcon, UnitSigil } from './icons.jsx'
import ItemName from './ItemName.jsx'
import { AbilityIcon } from './PixelArt.jsx'
import '../styles/cosmetics.css'

const find = (options, ids) => (ids || []).map(id => options.find(o => o.id === id)).filter(Boolean)

/**
 * The skin and giant weapon the hero shows in this deck. A deck with no kept look is played with what is
 * worn; one that says nothing of the weapon (saved before the giant ones) leaves the worn one.
 */
export function heroLook(preset, equipped) {
  const items = lookItems(preset.looks)
  const at = (place, keepWorn) => (keepWorn ? equipped[place] : items[place]) || null
  const weapon = `HERO_WEAPON:${preset.hero}`
  return { skin: at(`HERO_SKIN:${preset.hero}`, !preset.looks), weapon: at(weapon, !(weapon in items)) }
}

/** A titled block of the preview. */
const Part = ({ title, children, className = '' }) => (
  <div className={`deck-part ${className}`}>
    <h4>{title}</h4>
    {children}
  </div>
)

/** Passives and powers: the icon and the name, the description on hover. */
const Abilities = ({ list }) => {
  const { tr } = useLanguage()
  return (
    <ul className="deck-abilities">
      {list.map(a => <li key={a.id} title={tr(a.description)}><AbilityIcon of={a} /> <span>{tr(a.name)}</span></li>)}
    </ul>
  )
}

/**
 * Everything about the chosen slot. `children` are the actions of the screen. The class names
 * preset-card, preset-actions and empty are what the tutorial points at.
 */
export default function DeckPreview({ slot, preset, emptyNote, children }) {
  const { t, tr } = useLanguage()
  const { catalog, equipped } = useCosmetics()

  if (!preset) {
    return (
      <section className="deck-preview preset-card panel empty" aria-label={t('presets.slotEmpty', { slot })}>
        <div className="deck-preview-empty">
          <Icon name="chest" />
          <h3>{t('presets.slotEmpty', { slot })}</h3>
          <p>{emptyNote}</p>
          <div className="preset-actions">{children}</div>
        </div>
      </section>
    )
  }

  const hero = heroOf(preset.hero)
  const cards = find(CARD_OPTIONS.P1, preset.deckCards)
  const { skin, weapon } = heroLook(preset, equipped)
  const curve = manaCurve(cards)
  const tallest = Math.max(1, ...curve.map(b => b.count))
  const types = typeCounts(cards, UNIT_TYPES)
  const effects = groupCounts(cards).sort((a, b) => b.count - a.count).slice(0, 6)
  const build = deckBuild(preset)
  const paths = (TREES[preset.hero]?.paths || []).map(path => ({ ...path, points: spentInPath(preset.hero, build, path.id) })).filter(path => path.points)
  const items = lookItems(preset.looks)
  const worn = lookPlaces(preset.hero).map(place => itemOf(catalog, items[place])).filter(Boolean)

  return (
    <section className="deck-preview preset-card panel" aria-label={preset.name}>
      <div className="deck-preview-top">
        {hero && (
          <div className="deck-hero" aria-hidden="true">
            {/* In the skin; the weapon that goes with it, in the corner */}
            <HeroStrip id={skin || weapon || `skin_${hero.portrait}`} />
            {skin && weapon && <span className="deck-hero-weapon"><HeroStrip id={weapon} /></span>}
          </div>
        )}
        <div className="deck-head">
          <div className="deck-slot">{t('presets.slot', { slot })}</div>
          <h3>{preset.name}</h3>
          {hero && <p>{tr(hero.className)} · {tr(hero.name)}</p>}
          <p>{t('presets.cardCount', { count: cards.length })} · {t('presets.average', { mana: averageMana(cards).toFixed(1) })} <Icon name="mana" /></p>
          <div className="preset-actions">{children}</div>
        </div>
      </div>

      <div className="deck-parts">
        <Part title={t('presets.curve')}>
          <ol className="deck-curve">
            {curve.map(({ cost, count }) => (
              <li key={cost} aria-label={t('presets.curveBar', { cost, count })}>
                <b aria-hidden="true">{count || ''}</b>
                <span aria-hidden="true"><i style={{ height: `${(count / tallest) * 100}%` }} /></span>
                <small aria-hidden="true">{cost}</small>
              </li>
            ))}
          </ol>
          <ul className="deck-counts">
            {Object.entries(types).map(([key, count]) => (
              <li key={key}><UnitSigil type={UNIT_TYPES[key]} /> {t(`setup.deckTab.${key}`)} <b>{count}</b></li>
            ))}
          </ul>
        </Part>

        <Part title={t('presets.mainEffects')}>
          {effects.length === 0 ? <p className="preset-look-none">{t('presets.noEffects')}</p> : (
            <ul className="deck-counts">
              {effects.map(e => <li key={e.id}><EffectIcon effect={e.icon} /> {t(`setup.effectNames.${e.id}`)} <b>{e.count}</b></li>)}
            </ul>
          )}
        </Part>

        <Part title={t('presets.talents')}>
          {paths.length
            ? <ul className="deck-counts">{paths.map(path => <li key={path.id}><Icon name={path.icon} /> {tr(path.name)} <b>{path.points}</b></li>)}</ul>
            : <p className="preset-look-none">{t('presets.noTalents')}</p>}
        </Part>
        {hero && (
          <>
            <Part title={t('presets.heroPassive')}>
              <Abilities list={[{ ...hero.passive, id: hero.passive.kind, icon: 'shield' }]} />
              <p className="deck-passive">{tr(hero.passive.description)}</p>
            </Part>
            <Part title={t('presets.heroPower')}>
              <Abilities list={[signaturePower(preset.hero, build)]} />
            </Part>
          </>
        )}
        <Part title={t('presets.passives')}>
          <Abilities list={find(HERO_PASSIVE_OPTIONS.P1, preset.passiveSkills)} />
        </Part>
        <Part title={t('presets.powers')}>
          <Abilities list={find(HERO_POWER_OPTIONS.P1, preset.heroPowers)} />
        </Part>
        <Part title={t('presets.look')} className="deck-part-look">
          {worn.length
            ? <ul className="deck-abilities">{worn.map(item => <li key={item.id}><Icon name="star" /> <ItemName item={item} /></li>)}</ul>
            : <p className="preset-look-none">{t(preset.looks ? 'presets.lookDefault' : 'presets.lookNone')}</p>}
        </Part>

        <Part title={t('presets.deck')} className="deck-part-cards">
          <p className="deck-order">{t('presets.order')}</p>
          <ol className="deck-thumbs">
            {deckRuns(cards).map(({ card, count }, i) => (
              <li key={i} title={tr(card.name)}>
                <img src={card.image} alt={tr(card.name)} loading="lazy" onError={showClassArt(card.type)} />
                <span className="deck-thumb-cost">{card.mana}</span>
                {count > 1 && <span className="deck-thumb-count">x{count}</span>}
              </li>
            ))}
          </ol>
        </Part>
      </div>
    </section>
  )
}
