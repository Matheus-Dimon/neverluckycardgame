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
 * The talent tree of a hero: three paths side by side, in rows. Click adds a point, right click (or the
 * minus) takes it back. A row opens once the rows above it hold TIER_GATE points per row. At a crossroads
 * only one of the three can be held: another one takes its place. The last row also asks for points in its
 * own path. The build is the caller's (HeroSetup saves it on this device).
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

  const rows = Array.from({ length: TIERS }, (_, i) => i + 1)
  return (
    <div className="talent-backdrop" onClick={onClose}>
      <div className="talent-panel panel" role="dialog" aria-label={t('talents.title')} onClick={e => e.stopPropagation()}>
        <header className="talent-head">
          <h2>{t('talents.title')} · {tr(tree.name)}</h2>
          <span className="talent-points">{t('talents.points', { spent: used, total: points })}</span>
        </header>
        <p className="talent-note">{t('talents.note')}</p>

        <div className="talent-paths" aria-label={t('talents.paths')}>
          {tree.paths.map(path => (
            <span key={path.id}><Icon name={path.icon} /> {tr(path.name)} <em>{spentInPath(heroId, build, path.id)}</em></span>
          ))}
        </div>

        {rows.map(tier => {
          const open = tierOpen(heroId, build, tier)
          const nodes = tree.nodes.filter(n => n.tier === tier)
          const card = (node) => {
            const rank = build[node.id] || 0
            const reached = pathOpen(heroId, build, node)
            const canAdd = open && !!changeRank(heroId, build, node.id, 1, points)
            // The road not taken: it can still be, in place of the other
            const shut = !rank && node.fork && nodes.some(n => n.fork === node.fork && build[n.id])
            const path = tree.paths.find(p => p.id === node.path)
            return (
              <button
                type="button"
                key={node.id}
                className={`talent-node${rank ? ' talent-node--taken' : ''}${rank === node.max ? ' talent-node--full' : ''}${shut ? ' talent-node--shut' : ''}`}
                disabled={!canAdd && !rank}
                onClick={() => change(node.id, canAdd ? 1 : -1)}
                onContextMenu={e => { e.preventDefault(); change(node.id, -1) }}
              >
                <span className="talent-icon"><Icon name={node.icon} /></span>
                <strong>{tr(node.name)}</strong>
                {describeTalent(node, heroId).map(line => <small key={line}>{tr(line)}</small>)}
                {!reached && <small className="talent-need"><Icon name="lock" /> {t('talents.pathLocked', { points: PATH_GATE, path: tr(path.name) })}</small>}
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
          const columns = (list) => tree.paths.map(path => (
            <div key={path.id} className="talent-column">{list.filter(n => n.path === path.id).map(card)}</div>
          ))
          const free = nodes.filter(n => !n.fork), fork = nodes.filter(n => n.fork)
          return (
            <section key={tier} className={`talent-row${open ? '' : ' talent-row--locked'}`}>
              <h3>
                {t('talents.row', { tier })}
                {!open && <small> · {t('talents.locked', { points: (tier - 1) * TIER_GATE })}</small>}
              </h3>
              {free.length > 0 && <div className="talent-nodes">{columns(free)}</div>}
              {fork.length > 0 && (
                <div className="talent-fork">
                  <em>{t('talents.choice')}</em>
                  <div className="talent-nodes">{columns(fork)}</div>
                </div>
              )}
            </section>
          )
        })}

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
