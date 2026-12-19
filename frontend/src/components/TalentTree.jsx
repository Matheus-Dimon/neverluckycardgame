import React from 'react'
import { useLanguage } from '../context/LanguageContext'
import { heroOf } from '../utils/constants.js'
import {
  TALENT_POINTS, TIER_GATE, TIERS, TREES, changeRank, describeTalent, signaturePower, spent, tierOpen,
} from '../utils/talents.js'
import { sfx } from '../utils/sfx.js'
import Icon from './icons.jsx'
import '../styles/talents.css'

/**
 * The talent tree of a hero, as rows of talents: click adds a point, right click (or the minus)
 * takes it back. A row opens once the rows above it hold TIER_GATE points per row; the last row
 * is a choice of one. The build is the caller's (HeroSetup saves it on this device).
 */
export default function TalentTree({ heroId, build, onChange, onClose, points = TALENT_POINTS }) {
  const { t, tr } = useLanguage()
  const tree = TREES[heroId]
  if (!tree) return null
  const used = spent(heroId, build)
  const power = signaturePower(heroId, build, points)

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

        {rows.map(tier => {
          const open = tierOpen(heroId, build, tier)
          const nodes = tree.nodes.filter(n => n.tier === tier)
          const choice = nodes.some(n => n.choice)
          return (
            <section key={tier} className={`talent-row${open ? '' : ' talent-row--locked'}`}>
              <h3>
                {t('talents.row', { tier })}
                {choice && <em> · {t('talents.choice')}</em>}
                {!open && <small> · {t('talents.locked', { points: (tier - 1) * TIER_GATE })}</small>}
              </h3>
              <div className="talent-nodes">
                {nodes.map(node => {
                  const rank = build[node.id] || 0
                  const canAdd = open && !!changeRank(heroId, build, node.id, 1, points)
                  return (
                    <button
                      type="button"
                      key={node.id}
                      className={`talent-node${rank ? ' talent-node--taken' : ''}${rank === node.max ? ' talent-node--full' : ''}`}
                      disabled={!canAdd && !rank}
                      onClick={() => change(node.id, canAdd ? 1 : -1)}
                      onContextMenu={e => { e.preventDefault(); change(node.id, -1) }}
                      title={tr(describeTalent(node, heroId))}
                    >
                      <span className="talent-icon"><Icon name={node.icon} /></span>
                      <strong>{tr(node.name)}</strong>
                      <small>{tr(describeTalent(node, heroId))}</small>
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
                })}
              </div>
            </section>
          )
        })}

        {power && (
          <div className="talent-power panel-flat">
            <small>{power === heroOf(heroId)?.altPower ? t('talents.newPower') : t('setup.heroPower')}</small>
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
