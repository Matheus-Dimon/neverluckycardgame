import React from 'react'
import { useLanguage } from '../context/LanguageContext'
import { heroOf } from '../utils/constants.js'
import {
  CAPSTONE_TIER, TALENT_POINTS, TIER_GATE, TIERS, TREES, boostPower, changeRank, describeTalent, signaturePower, spent, spentInPath, talentStats, tierOpen,
} from '../utils/talents.js'
import { sfx } from '../utils/sfx.js'
import Icon from './icons.jsx'
import { AbilityIcon } from './PixelArt.jsx'
import '../styles/talents.css'

/**
 * The talent tree of a hero: each path is a lane of its own, in its own colour, with what it is about
 * written on it, and runs from the first step to the last. Click adds a point, right click (or the minus)
 * takes it back. A step of a path opens once the ones before it, in that path, hold TIER_GATE points each.
 * Only one of the three talents of a step can be held, and another one takes its place. A full path opens
 * its three special powers, at no point cost; only one in the whole tree. The build is the caller's: the deck
 * being edited (TalentSetup) or the run of the Dungeon (the dialog below).
 */
export function TalentBoard({ heroId, build, onChange, points = TALENT_POINTS }) {
  const { t, tr } = useLanguage()
  const tree = TREES[heroId]
  if (!tree) return null
  const own = signaturePower(heroId, build, points)
  const stats = talentStats(heroId, build, points)
  const power = boostPower(own, stats)

  const change = (id, step) => {
    const next = changeRank(heroId, build, id, step, points)
    if (!next) return
    sfx.play(step > 0 ? 'select' : 'deselect')
    onChange(next)
  }

  const steps = Array.from({ length: TIERS }, (_, i) => i + 1)
  const card = (node) => {
    const rank = build[node.id] || 0
    const open = tierOpen(heroId, build, node.tier, node.path)
    const canAdd = open && !!changeRank(heroId, build, node.id, 1, points)
    // The road not taken: it can still be, in place of the other
    const shut = !rank && tree.nodes.some(n => n.fork === node.fork && build[n.id])
    // A power of the end of a path: as these talents bring it, its mana instead of ranks and points
    const special = node.tier === CAPSTONE_TIER && boostPower(heroOf(heroId).specials.find(p => p.id === node.id), stats)
    return (
      <button
        type="button"
        key={node.id}
        className={`talent-node talent-node--fork${rank ? ' talent-node--taken' : ''}${rank === node.max ? ' talent-node--full' : ''}${shut ? ' talent-node--shut' : ''}`}
        disabled={!canAdd && !rank}
        title={t(special ? 'talents.capstoneChoice' : 'talents.choice')}
        onClick={() => change(node.id, canAdd ? 1 : -1)}
        onContextMenu={e => { e.preventDefault(); change(node.id, -1) }}
      >
        <span className="talent-icon">{special ? <AbilityIcon of={special} /> : <Icon name={node.icon} />}</span>
        <strong>{tr(node.name)}</strong>
        {(special ? [special.description] : describeTalent(node, heroId)).map(line => <small key={line}>{tr(line)}</small>)}
        <span className="talent-rank">
          {special ? <>{special.cost} <Icon name="mana" /></> : <>{t('talents.rank', { rank, max: node.max })} · {t('talents.cost', { cost: node.cost })}</>}
        </span>
        {rank > 0 && (
          <span
            className="talent-minus"
            role="button"
            aria-label="-1"
            onClick={e => { e.stopPropagation(); change(node.id, -1) }}
          >−</span>
        )}
      </button>
    )
  }
  return (
    <>
      <p className="talent-note">{t('talents.note')}</p>

      <div className="talent-lanes">
        <div className="talent-steps" aria-hidden="true">
          {steps.map(tier => <span key={tier}>{t('talents.row', { tier })}</span>)}
        </div>
        {tree.paths.map(path => (
          <section key={path.id} className="talent-lane" data-tone={path.tone} aria-label={tr(path.name)}>
            <header className="talent-lane-head">
              <span className="talent-lane-icon"><Icon name={path.icon} /></span>
              <h3>{tr(path.name)}</h3>
              <p>{tr(path.about)}</p>
              <em>{t('talents.inPath', { points: spentInPath(heroId, build, path.id) })}</em>
            </header>
            {steps.map(tier => (
              <div key={tier} className={`talent-step${tierOpen(heroId, build, tier, path.id) ? '' : ' talent-step--locked'}`}>
                <small className="talent-step-name">
                  {t('talents.row', { tier })}
                  {!tierOpen(heroId, build, tier, path.id) && ` · ${t('talents.locked', { points: (tier - 1) * TIER_GATE })}`}
                </small>
                {tree.nodes.filter(n => n.tier === tier && n.path === path.id).map(card)}
              </div>
            ))}
            <div className={`talent-capstones${tierOpen(heroId, build, CAPSTONE_TIER, path.id) ? '' : ' talent-capstones--locked'}`}>
              <small>
                {t('talents.capstone')}
                {!tierOpen(heroId, build, CAPSTONE_TIER, path.id) && ` · ${t('talents.locked', { points: TIERS * TIER_GATE })}`}
              </small>
              {tree.nodes.filter(n => n.tier === CAPSTONE_TIER && n.path === path.id).map(card)}
            </div>
          </section>
        ))}
      </div>
      <p className="talent-legend"><Icon name="chevrons" /> {t('talents.choice')}</p>

      {power && (
        <div className="talent-power panel-flat">
          <small>{own === heroOf(heroId)?.power ? t('setup.heroPower') : t('talents.newPower')}</small>
          <strong><AbilityIcon of={power} /> {tr(power.name)} <em>{power.cost}<Icon name="mana" /></em></strong>
          <p>{tr(power.description)}</p>
        </div>
      )}
    </>
  )
}

/** The name of the tree, the points spent and the way to take them all back. */
export function TalentHead({ heroId, build, onChange, points = TALENT_POINTS }) {
  const { t, tr } = useLanguage()
  const used = spent(heroId, build)
  return (
    <header className="talent-head">
      <h2>{t('talents.title')} · {tr(TREES[heroId]?.name || '')}</h2>
      <span className="talent-points">{t('talents.points', { spent: used, total: points })}</span>
      <button type="button" className="btn btn-small" disabled={!used} onClick={() => { sfx.play('deselect'); onChange({}) }}>
        <Icon name="back" /> {t('talents.reset')}
      </button>
    </header>
  )
}

/** The tree over the screen, for the points won floor by floor in the Dungeon (RoguePage). */
export default function TalentTree({ onClose, ...tree }) {
  const { t } = useLanguage()
  return (
    <div className="talent-backdrop" onClick={onClose}>
      <div className="talent-panel panel" role="dialog" aria-label={t('talents.title')} onClick={e => e.stopPropagation()}>
        <TalentHead {...tree} />
        <TalentBoard {...tree} />
        <footer className="talent-foot">
          <button type="button" className="btn btn-primary" onClick={onClose}>
            <Icon name="check" /> {t('talents.close')}
          </button>
        </footer>
      </div>
    </div>
  )
}
