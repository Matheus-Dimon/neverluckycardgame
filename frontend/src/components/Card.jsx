import React from 'react'
import { motion } from 'framer-motion'
import { gsap } from 'gsap'
import CardTooltip from './CardTooltip'
import FxRim from './FxRim.jsx'
import { useLanguage } from '../context/LanguageContext'
import useInfo from '../hooks/useInfo.js'
import { showClassArt } from '../utils/helpers.js'
import { isSpell } from '../utils/cards.js'
import { isFrozen, isShielded } from '../utils/rules.js'
import { UnitSigil, EffectIcon, effectKind } from './icons.jsx'
import '../styles/cards.css'

export default function Card({
  card,
  isField = false,
  onClick,
  className = '',
  selected = false,
  isTargetable = false,
  playable = false,
  combatState = null, // 'ready' | 'summoned' | 'attacked' (só em campo)
  healBonus = 0, // what the hero of its side adds to every cure (healPower)
  inert = false, // clicar nela agora não faz nada: no celular, o toque mostra a descrição
}) {
  const { tr } = useLanguage()
  const [info, infoHandlers] = useInfo({ inert })
  const tiltRef = React.useRef(null)
  const rotX = React.useRef(null)
  const rotY = React.useRef(null)

  const attack = card.attack || card.currentAttack || 0
  const defense = card.defense || 0
  const cures = card.healValue || card.currentHeal || 0, heal = cures > 0 ? cures + healBonus : 0

  const spell = isSpell(card)
  const discounted = card.printedMana != null && card.mana < card.printedMana
  const sizeClass = isField ? 'card-field' : 'card-hand'
  const factionClass = card.id?.startsWith('p1_') ? 'faction-luz' : 'faction-trevas'
  const rarityClass = `rarity-${(card.rarity || 'common').toLowerCase()}`

  const effects = (card.effects || []).filter((e) => e && e.effect)
  const shownEffects = effects.slice(0, 3)
  const extraEffects = effects.length - shownEffects.length

  // Pointer-driven 3D tilt + foil sheen (GSAP, applied to inner element so it
  // never fights framer-motion's hover/layout transforms on the outer wrapper).
  React.useEffect(() => {
    const el = tiltRef.current
    if (!el) return
    rotX.current = gsap.quickTo(el, 'rotationX', { duration: 0.45, ease: 'power2.out' })
    rotY.current = gsap.quickTo(el, 'rotationY', { duration: 0.45, ease: 'power2.out' })
    return () => gsap.killTweensOf(el)
  }, [])

  const handleMove = (e) => {
    const el = tiltRef.current
    if (!el || e.pointerType !== 'mouse') return
    const r = el.getBoundingClientRect()
    const px = (e.clientX - r.left) / r.width
    const py = (e.clientY - r.top) / r.height
    rotY.current?.((px - 0.5) * 15)
    rotX.current?.(-(py - 0.5) * 15)
    el.style.setProperty('--mx', (px * 100).toFixed(1))
    el.style.setProperty('--my', (py * 100).toFixed(1))
  }

  const handleLeave = (e) => {
    infoHandlers.onPointerLeave(e)
    rotX.current?.(0)
    rotY.current?.(0)
    const el = tiltRef.current
    if (el) {
      el.style.setProperty('--mx', '50')
      el.style.setProperty('--my', '50')
    }
  }

  const outerClass = [
    'card',
    'nl',
    sizeClass,
    factionClass,
    rarityClass,
    className,
    selected ? 'selected' : '',
    isTargetable ? 'target-highlight' : '',
    combatState === 'ready' ? 'unit-attackable' : '',
    combatState === 'summoned' ? 'unit-summoned' : '',
    combatState === 'attacked' ? 'unit-attacked' : '',
    isField ? '' : playable ? 'playable' : 'not-playable',
    spell ? 'card-spell' : '',
    isField && isFrozen(card) ? 'unit-frozen' : '',
    isField && isShielded(card) ? 'unit-shielded' : '',
  ]
    .filter(Boolean)
    .join(' ')

  return (
    <motion.div
      data-card-id={card.id}
      onClick={() => onClick && onClick(card)}
      className={outerClass}
      {...infoHandlers}
      onPointerLeave={handleLeave}
      onPointerMove={handleMove}
      whileHover={{ scale: 1.06, transition: { duration: 0.18 } }}
      whileTap={{ scale: 0.96, transition: { duration: 0.1 } }}
      initial={{ opacity: 0, y: 18 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, scale: 0.82 }}
      transition={{ type: 'spring', stiffness: 300, damping: 28 }}
    >
      {info && <CardTooltip card={card} anchor={info} />}

      <div className="nlc-tilt" ref={tiltRef}>
        <div className="nlc-frame">
          <FxRim />
          {/* The own effect of a paid frame (styles/cosmetic-fx.css); empty and hidden otherwise */}
          <i className="nlc-frame-fx" aria-hidden="true" />
          <div className="nlc-art">
            <img
              src={card.image}
              alt={tr(card.name)}
              draggable={false}
              onError={showClassArt(card.type)}
            />
            <div className="nlc-sheen" />
          </div>

          {!isField && (
            <div className={`nlc-mana${discounted ? ' nlc-mana--cheaper' : ''}`}>
              <span>{card.mana}</span>
            </div>
          )}

          <div className="nlc-sigil">
            <UnitSigil type={card.type} />
          </div>

          {!isField && <div className="nlc-name">{tr(card.name)}</div>}

          {shownEffects.length > 0 && (
            <div className="nlc-keywords">
              {shownEffects.map((eff, idx) => (
                <span
                  key={idx}
                  className="nlc-chip"
                  data-kind={effectKind(eff.effect)}
                >
                  <EffectIcon effect={eff.effect} />
                </span>
              ))}
              {extraEffects > 0 && <span className="nlc-chip nlc-chip--more">+{extraEffects}</span>}
            </div>
          )}

          {/* A spell has no body: what it does is in its chips and in its description */}
          {spell ? null : heal > 0 ? (
            <div className="nlc-stat nlc-stat--heal">
              <span>{heal}</span>
            </div>
          ) : (
            <div className="nlc-stat nlc-stat--atk">
              <span>{attack}</span>
            </div>
          )}
          {!spell && (
            <div className="nlc-stat nlc-stat--def">
              <span>{defense}</span>
            </div>
          )}

          <div className="nlc-rarity-gem" />
        </div>
      </div>
    </motion.div>
  )
}
