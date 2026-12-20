import React from 'react'
import { useLanguage } from '../context/LanguageContext'
import { heroOf } from '../utils/constants.js'
import {
  PATH_GATE, TALENT_POINTS, TIER_GATE, TIERS, TREES, boostPower, changeRank, describeTalent, pathOpen, signaturePower, spent, spentInPath, talentStats, tierOpen,
} from '../utils/talents.js'
import { sfx } from '../utils/sfx.js'
import Icon from './icons.jsx'
import '../styles/talents.css'

/**
 * The talent tree of a hero: each path is a lane of its own, in its own colour, with what it is about
 * written on it, and runs from the first step to the last. Click adds a point, right click (or the minus)
 * takes it back. A step opens once the ones before it hold TIER_GATE points each. A crossroads crosses the
 * lanes: only one of its three talents can be held, and another one takes its place. The last step also asks
 * for points in its own path. The build is the caller's (HeroSetup saves it on this device).
 */
export default function TalentTree({ heroId, build, onChange, onClose, points = TALENT_POINTS }) {
  const { t, tr } = useLanguage()
  const tree = TREES[heroId]
  if (!tree) return null
  const used = spent(heroId, build)
  const own = signaturePower(heroId, build, points)
  const power = boostPower(own, talentStats(heroId, build, points))

  const change = (id, step) => {
    const next = changeRank(heroId, build, id, step, points)
    if (!next) return
    sfx.play(step > 0 ? 'select' : 'deselect')
    onChange(next)
  }

  const steps = Array.from({ length: TIERS }, (_, i) => i + 1)
  const card = (node, path) => {
    const rank = build[node.id] || 0
    const canAdd = tierOpen(heroId, build, node.tier) && !!changeRank(heroId, build, node.id, 1, points)
    // The road not taken: it can still be, in place of the other
    const shut = !rank && node.fork && tree.nodes.some(n => n.fork === node.fork && build[n.id])
    return (
      <button
        type="button"
        key={node.id}
        className={`talent-node${node.fork ? ' talent-node--fork' : ''}${rank ? ' talent-node--taken' : ''}${rank === node.max ? ' talent-node--full' : ''}${shut ? ' talent-node--shut' : ''}`}
        disabled={!canAdd && !rank}
        title={node.fork ? t('talents.choice') : undefined}
        onClick={() => change(node.id, canAdd ? 1 : -1)}
        onContextMenu={e => { e.preventDefault(); change(node.id, -1) }}
      >
        <span className="talent-icon"><Icon name={node.icon} /></span>
        <strong>{tr(node.name)}</strong>
        {describeTalent(node, heroId).map(line => <small key={line}>{tr(line)}</small>)}
        {!pathOpen(heroId, build, node) && <small className="talent-need"><Icon name="lock" /> {t('talents.pathLocked', { points: PATH_GATE, path: tr(path.name) })}</small>}
        <span className="talent-rank">{t('talents.rank', { rank, max: node.max })}</span>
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
    <div className="talent-backdrop" onClick={onClose}>
      <div className="talent-panel panel" role="dialog" aria-label={t('talents.title')} onClick={e => e.stopPropagation()}>
        <header className="talent-head">
          <h2>{t('talents.title')} · {tr(tree.name)}</h2>
          <span className="talent-points">{t('talents.points', { spent: used, total: points })}</span>
        </header>
        <p className="talent-note">{t('talents.note')}</p>

        <div className="talent-lanes">
          <div className="talent-steps" aria-hidden="true">
            {steps.map(tier => (
              <span key={tier} className={tierOpen(heroId, build, tier) ? '' : 'is-locked'}>
                {t('talents.row', { tier })}
                {!tierOpen(heroId, build, tier) && <small><Icon name="lock" /> {t('talents.locked', { points: (tier - 1) * TIER_GATE })}</small>}
              </span>
            ))}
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
                <div key={tier} className={`talent-step${tierOpen(heroId, build, tier) ? '' : ' talent-step--locked'}`}>
                  <small className="talent-step-name">
                    {t('talents.row', { tier })}
                    {!tierOpen(heroId, build, tier) && ` · ${t('talents.locked', { points: (tier - 1) * TIER_GATE })}`}
                  </small>
                  {tree.nodes.filter(n => n.tier === tier && n.path === path.id).map(node => card(node, path))}
                </div>
              ))}
            </section>
          ))}
        </div>
        <p className="talent-legend"><Icon name="chevrons" /> {t('talents.choice')}</p>

        {power && (
          <div className="talent-power panel-flat">
            <small>{own === heroOf(heroId)?.altPower ? t('talents.newPower') : t('setup.heroPower')}</small>
            <strong><Icon name={power.icon} /> {tr(power.name)} <em>{power.cost}<Icon name="mana" /></em></strong>
            <p>{tr(power.description)}</p>
          </div>
        )}

        <footer className="talent-foot">
          <button type="button" className="btn" disabled={!used} onClick={() => { sfx.play('deselect'); onChange({}) }}>
            <Icon name="back" /> {t('talents.reset')}
          </button>
          <button type="button" className="btn btn-primary" onClick={onClose}>
            <Icon name="check" /> {t('talents.close')}
          </button>
        </footer>
      </div>
    </div>
  )
}
