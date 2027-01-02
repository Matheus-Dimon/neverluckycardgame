import React, { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { gsap } from 'gsap'
import Hero from './Hero'
import Card from './Card'
import { Portrait } from './PixelArt'
import { combatFX } from './CombatFX'
import { spellFX } from './SpellFX.js'
import { CARD_OPTIONS } from '../utils/cards.js'
import { heroOf } from '../utils/constants.js'
import { SKIN_PORTRAIT, skinPortrait } from '../utils/cosmeticLook.js'
import { BLESS_AT, BOW_DRAW, SNEEZE_AT, STRUM_AT, bless, drawBow, headbutt, heroFrame, reducedMotion, sneeze, strum } from '../utils/heroMotion.js'
import { useLanguage } from '../context/LanguageContext'
import { HoloSpot, holograms, useHolograms } from '../holograms/index.js'
import { DRESS } from '../holograms/dress.js'
import { WEAPONS } from '../holograms/weapons.js'
import { stripUrl } from './CosmeticPreview'
import { lands } from '../vfx/weapons.js'
import { vfx } from '../vfx/target.js'
import { schoolOfPower } from '../utils/soundContext.js'
import { useCosmetics } from '../utils/cosmetics.js'
import '../styles/board.css'
import '../styles/cosmetics.css'
import '../styles/hero-stage.css'
import FxRim from './FxRim.jsx'

const KEY = 'shop-peek' // data-hero of the hero in the preview; the gestures find it by this
const WIDTH = 468 // less where the screen is narrower
const FIRST_GESTURE = 900 // after the portrait has come in turning (ms)
const EVERY = 2800

// An enemy unit for the power to hit, from the dark side's cards
const TARGET = CARD_OPTIONS.P2.find(card => card.rarity === 'COMMON') || CARD_OPTIONS.P2[0]

/** When the blow of each hero's power lands, from the start of the gesture (ms). */
const HIT_AT = { WARRIOR: 400, ARCHER: BOW_DRAW + 180, MAGE: SNEEZE_AT + 120, PRIESTESS: BLESS_AT, ENCHANTRESS: STRUM_AT }

/**
 * A hero look as it is in a match: the same niche the board draws (frame and gems of the rarity,
 * the gleam, the legendary aura, the portrait that comes in turning), playing the hero's power on
 * an enemy unit over and over, with the list of what changes. Beside it the hero's hologram, from
 * head to foot, in the light of the look, making the same gesture. A giant weapon is shown the
 * same way, in the hands of the hero in whatever skin the player wears. Shown beside the item in the shop
 * while the pointer is over it (or after a tap, where there is no pointer).
 */
export default function SkinPeek({ item, anchor }) {
  const { t, tr } = useLanguage()
  const hero = heroOf(item.hero)
  const weapon = item.type === 'HERO_WEAPON' ? WEAPONS[item.id] : null
  const { catalog, equipped } = useCosmetics()
  // The skin on show: the item itself, or the one worn under the weapon
  const skin = weapon ? equipped[`HERO_SKIN:${item.hero}`] || null : item.id
  const skinRarity = weapon ? catalog.find(one => one.id === skin)?.rarity : item.rarity
  const box = useRef(null)
  const target = useRef(null)
  const arrow = useRef(null)
  const stage = useRef(null)
  const [place, setPlace] = useState(null)
  const holo = useHolograms(true)
  const [standing, setStanding] = useState(false) // whether the hologram is up (until then, the drawing)
  const width = Math.min(WIDTH, window.innerWidth - 16)

  // Beside the item: to the right where it fits, else to the left, else over it
  useLayoutEffect(() => {
    if (!anchor || !box.current) return
    const rect = anchor.getBoundingClientRect()
    const height = box.current.offsetHeight
    const gap = 12, margin = 8
    let left = rect.right + gap
    if (left + width > window.innerWidth - margin) left = rect.left - gap - width
    if (left < margin) left = Math.max(margin, Math.min(rect.left + (rect.width - width) / 2, window.innerWidth - width - margin))
    const top = Math.max(margin, Math.min(rect.top, window.innerHeight - height - margin))
    setPlace({ left, top })
  }, [anchor, width])

  useEffect(() => {
    if (!holo) { setStanding(false); return }
    const look = setInterval(() => setStanding(holograms.hasHero(KEY)), 150)
    return () => clearInterval(look)
  }, [holo])

  // The power, again and again: the hero's gesture, then the unit shakes where the blow lands,
  // with the light of the look as it is in a match (drawn on the board's canvas, raised over this)
  useEffect(() => {
    if (!hero || reducedMotion()) return
    spellFX.setLook(KEY, skin, skinRarity)
    combatFX.raise(true)
    const timers = []
    const centre = (el) => {
      const r = el.getBoundingClientRect()
      return { x: r.left + r.width / 2, y: r.top + r.height / 2 }
    }
    const play = () => {
      const unit = target.current
      if (!unit) return
      const rect = unit.getBoundingClientRect()
      const me = heroFrame(KEY)
      const school = schoolOfPower(hero.power.effect, hero.power.id), strike = hero.power.effect === 'strike', lasts = HIT_AT[hero.id] || 400
      const to = centre(unit)
      const leaves = holograms.cast({ key: KEY, school, strike, to: [to], duration: lasts, flies: !weapon })
      // What a giant weapon lets go has its own tail, as in a match
      if (weapon && !strike && leaves !== null) {
        const hand = holograms.cueOf(`hero:${KEY}`)?.hand || holograms.bodyOf(`hero:${KEY}`)
        if (hand) timers.push(setTimeout(() => combatFX.projectile(hand, to, hero.id === 'ARCHER' ? 'arrow' : 'spark', 0, null, { flight: lasts - leaves, school, size: rect.height, weapon }), leaves))
      }
      if (me) { const { x, y } = centre(me); spellFX.cast(KEY, x, y) }
      if (hero.id === 'WARRIOR') headbutt(KEY, rect)
      else if (hero.id === 'ARCHER') drawBow(KEY, rect)
      else if (hero.id === 'PRIESTESS') bless(KEY)
      else if (hero.id === 'ENCHANTRESS') strum(KEY)
      else sneeze(KEY, -1) // the enemy is above, as on the board
      if (hero.id === 'ARCHER') timers.push(setTimeout(shoot, BOW_DRAW))
      timers.push(setTimeout(hit, HIT_AT[hero.id] || 400))
    }
    // Dom Robinaldo's arrow, from the top of his portrait to the bottom of the unit
    const shoot = () => {
      const el = arrow.current, from = heroFrame(KEY), unit = target.current
      if (!el || !from || !unit || !stage.current) return
      const base = stage.current.getBoundingClientRect(), a = from.getBoundingClientRect(), b = unit.getBoundingClientRect()
      const x0 = a.left + a.width / 2 - base.left, y0 = a.top - base.top
      const x1 = b.left + b.width / 2 - base.left, y1 = b.bottom - base.top
      const angle = Math.atan2(x1 - x0, y0 - y1) * 180 / Math.PI
      gsap.fromTo(el, { opacity: 1, x: x0, y: y0, rotation: angle }, {
        x: x1, y: y1, duration: 0.18, ease: 'none', onComplete: () => gsap.set(el, { opacity: 0 }),
      })
    }
    const hit = () => {
      const unit = target.current
      if (!unit) return
      // Hers hurts nobody: whoever stands there is the better for it
      if (hero.id === 'PRIESTESS') {
        const at = centre(unit)
        combatFX.play('heal', at.x, at.y, { size: unit.offsetHeight })
        spellFX.impact(KEY, at.x, at.y, { thin: true })
        return
      }
      gsap.killTweensOf(unit)
      gsap.fromTo(unit, { x: 0 }, {
        x: 'random(-4, 4, 1)', duration: 0.045, repeat: 6, yoyo: true, repeatRefresh: true, ease: 'none',
        onComplete: () => gsap.set(unit, { x: 0 }),
      })
      unit.classList.remove('is-hit')
      void unit.offsetWidth // restart the flash
      unit.classList.add('is-hit')
      const { x, y } = centre(unit)
      spellFX.impact(KEY, x, y, hero.id === 'ARCHER' ? { thin: true, scale: 0.75 } : {})
      if (weapon && hero.id === 'WARRIOR' && vfx.ready) lands(weapon, x, y, unit.offsetHeight)
    }
    timers.push(setTimeout(play, FIRST_GESTURE))
    const loop = setInterval(play, EVERY)
    return () => {
      clearInterval(loop)
      timers.forEach(clearTimeout)
      if (target.current) gsap.killTweensOf(target.current)
      spellFX.setLook(KEY, null)
      combatFX.raise(false)
    }
  }, [hero, item.id, weapon, skin, skinRarity])

  if (!hero) return null

  const rarity = item.rarity
  const who = skinPortrait(skin, hero.portrait)
  const effects = weapon ? [
    ...['a', 'b', 'c'].map(line => t(`shop.weapon.fx.${item.id}.${line}`)),
    hero.id === 'WARRIOR' && t('shop.weapon.shield'),
    t('shop.weapon.replaces'),
  ] : [
    (DRESS[item.id] || SKIN_PORTRAIT[item.id]) && t(`shop.peek.dress.${item.id}`),
    t(SKIN_PORTRAIT[item.id] ? 'shop.peek.ownPortrait' : 'shop.peek.palette'),
    t('shop.peek.frame', { rarity: t(`shop.rarity.${rarity}`), look: t(`shop.peek.rim.${rarity}`) }),
    rarity !== 'COMMON' && t('shop.peek.sheen'),
    t('shop.peek.particles'),
    rarity === 'LEGENDARY' && t('shop.peek.aura'),
    t('shop.peek.entrance'),
    t('shop.peek.gesture', { power: tr(hero.power.name) }),
    t('shop.peek.spell'),
    holo && t('shop.peek.hologram'),
  ].filter(Boolean)

  return createPortal(
    <div ref={box} className={`skin-peek panel rarity-${rarity.toLowerCase()}`} role="tooltip"
      style={{ width, left: place?.left ?? -9999, top: place?.top ?? 0, visibility: place ? 'visible' : 'hidden' }}>
      <FxRim />
      <h4 className="skin-peek-title">{t('shop.peek.title')}</h4>
      <div className="skin-peek-scene">
        <div className={`skin-peek-holo ${standing ? 'is-standing' : ''}`} data-skin={skin || undefined}>
          <span className="hero-altar" aria-hidden="true" />
          <span className="hero-stage-picture weapon-strip" style={{ backgroundImage: `url(${stripUrl(item.id)})` }} />
          <HoloSpot portrait={who} name={KEY} skin={skin} weapon={weapon ? item.id : null} side="mine" />
        </div>
        <div ref={stage} className="skin-peek-stage">
          <div ref={target} className="skin-peek-target">
            <Card card={{ ...TARGET, id: 'p2_peek' }} inert />
          </div>
          {hero.id === 'ARCHER' && <span ref={arrow} className="skin-peek-arrow" aria-hidden="true" />}
          <Hero
            heroKey={KEY}
            name={tr(hero.name)}
            hp={30}
            mana={5}
            look={{ skin }}
            rarity={skinRarity}
            portrait={<Portrait who={who} face className="hero-img" />}
          />
        </div>
      </div>
      <ul className="skin-peek-effects">
        {effects.map(text => <li key={text}>{text}</li>)}
      </ul>
      <p className="skin-peek-note">{t('shop.peek.looksOnly')}</p>
    </div>,
    document.body,
  )
}
