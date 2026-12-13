import React, { useContext } from 'react'
import Hero from './Hero'
import BattlefieldLane from './BattlefieldLane'
import Hand from './Hand'
import { GameContext } from '../context/GameContext.jsx'
import { useLanguage } from '../context/LanguageContext'
import HeroPowerBadge from './HeroPowerBadge.jsx'
import GameOverModal from './GameOverModal.jsx'
import InstructionsPanel from './InstructionsPanel.jsx'
import GameLog from './GameLog.jsx'
import AnimationLayer from './AnimationLayer.jsx'
import AmbientFX from './AmbientFX.jsx'
import { combatFX } from './CombatFX.jsx'
import ImmersiveTutorial from './ImmersiveTutorial.jsx'
import { HERO_IMAGES, HERO_PASSIVE_OPTIONS } from '../utils/constants.js'
import { director, buildAttackEvent, buildHeroPowerEvent } from '../utils/AnimationDirector.js'
import { gsap } from 'gsap'
import '../styles/board-fx.css'

// Sistema de sons MELHORADO
const playSound = (type) => {
  try {
    const sounds = {
      warrior_attack: () => {
        const audio = new Audio('/src/SoundEffects/guerreiros.wav')
        audio.volume = 0.8
        audio.play().catch(err => console.log('Audio play error:', err))
      },
      archer_attack: () => {
        const audio = new Audio('/src/SoundEffects/arqueiros.wav')
        audio.volume = 0.8
        audio.play().catch(err => console.log('Audio play error:', err))
      },
      cleric_attack: () => {
        const audio = new Audio('/src/SoundEffects/clerigos.wav')
        audio.volume = 0.8
        audio.play().catch(err => console.log('Audio play error:', err))
      },
      cardPlaySynth: () => {
        const ctx = new AudioContext()
        const osc = ctx.createOscillator()
        const gain = ctx.createGain()
        osc.connect(gain)
        gain.connect(ctx.destination)
        osc.frequency.value = 200
        gain.gain.setValueAtTime(0.3, ctx.currentTime)
        gain.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + 0.3)
        osc.start(ctx.currentTime)
        osc.stop(ctx.currentTime + 0.3)
      },
      // Som de ESPADA normal - curto e seco
      sword_normal: () => {
        const osc = ctx.createOscillator()
        const gain = ctx.createGain()
        const filter = ctx.createBiquadFilter()

        filter.type = 'bandpass'
        filter.frequency.value = 1000

        osc.connect(filter)
        filter.connect(gain)
        gain.connect(ctx.destination)

        osc.type = 'sawtooth'
        osc.frequency.setValueAtTime(400, ctx.currentTime)
        osc.frequency.exponentialRampToValueAtTime(100, ctx.currentTime + 0.12)

        gain.gain.setValueAtTime(0.6, ctx.currentTime)
        gain.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + 0.12)

        osc.start(ctx.currentTime)
        osc.stop(ctx.currentTime + 0.12)
      },
      // Som de ESPADA crítico - mais intenso com brilho adicional
      sword_critical: () => {
        // Base strike
        const osc1 = ctx.createOscillator()
        const gain1 = ctx.createGain()
        const filter1 = ctx.createBiquadFilter()

        filter1.type = 'bandpass'
        filter1.frequency.value = 1000

        osc1.connect(filter1)
        filter1.connect(gain1)
        gain1.connect(ctx.destination)

        osc1.type = 'sawtooth'
        osc1.frequency.setValueAtTime(400, ctx.currentTime)
        osc1.frequency.exponentialRampToValueAtTime(100, ctx.currentTime + 0.2)

        gain1.gain.setValueAtTime(0.7, ctx.currentTime)
        gain1.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + 0.2)

        osc1.start(ctx.currentTime)
        osc1.stop(ctx.currentTime + 0.2)

        // Critical shimmer
        const osc2 = ctx.createOscillator()
        const gain2 = ctx.createGain()
        osc2.connect(gain2)
        gain2.connect(ctx.destination)
        osc2.type = 'sine'
        osc2.frequency.value = 1500
        gain2.gain.setValueAtTime(0.4, ctx.currentTime + 0.1)
        gain2.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + 0.4)
        osc2.start(ctx.currentTime + 0.1)
        osc2.stop(ctx.currentTime + 0.4)
      },
      // Som de FLECHA - whizz lançamento + impacto
      arrow: () => {
        // Launch whizz
        const osc1 = ctx.createOscillator()
        const gain1 = ctx.createGain()

        osc1.connect(gain1)
        gain1.connect(ctx.destination)

        osc1.type = 'sine'
        osc1.frequency.setValueAtTime(2000, ctx.currentTime)
        osc1.frequency.exponentialRampToValueAtTime(1200, ctx.currentTime + 0.15)

        gain1.gain.setValueAtTime(0.5, ctx.currentTime)
        gain1.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + 0.15)

        osc1.start(ctx.currentTime)
        osc1.stop(ctx.currentTime + 0.15)

        // Impact
        const osc2 = ctx.createOscillator()
        const gain2 = ctx.createGain()
        osc2.connect(gain2)
        gain2.connect(ctx.destination)
        osc2.type = 'square'
        osc2.frequency.value = 120
        gain2.gain.setValueAtTime(0.6, ctx.currentTime + 0.15)
        gain2.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + 0.3)
        osc2.start(ctx.currentTime + 0.15)
        osc2.stop(ctx.currentTime + 0.3)
      },
      impact: () => {
        const osc = ctx.createOscillator()
        const gain = ctx.createGain()
        osc.connect(gain)
        gain.connect(ctx.destination)
        osc.type = 'square'
        osc.frequency.value = 80
        gain.gain.setValueAtTime(0.5, ctx.currentTime)
        gain.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + 0.15)
        osc.start(ctx.currentTime)
        osc.stop(ctx.currentTime + 0.15)
      },
      heroPower: () => {
        const osc = ctx.createOscillator()
        const gain = ctx.createGain()
        osc.connect(gain)
        gain.connect(ctx.destination)
        osc.type = 'sine'
        osc.frequency.setValueAtTime(400, ctx.currentTime)
        osc.frequency.exponentialRampToValueAtTime(800, ctx.currentTime + 0.3)
        gain.gain.setValueAtTime(0.3, ctx.currentTime)
        gain.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + 0.3)
        osc.start(ctx.currentTime)
        osc.stop(ctx.currentTime + 0.3)
      },
      // Cura sutil - curta e suave
      heal_small: () => {
        const osc1 = ctx.createOscillator()
        const gain1 = ctx.createGain()
        osc1.connect(gain1)
        gain1.connect(ctx.destination)
        osc1.type = 'sine'
        osc1.frequency.value = 800
        gain1.gain.setValueAtTime(0.4, ctx.currentTime)
        gain1.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + 0.25)
        osc1.start(ctx.currentTime)
        osc1.stop(ctx.currentTime + 0.25)

        const osc2 = ctx.createOscillator()
        const gain2 = ctx.createGain()
        osc2.connect(gain2)
        gain2.connect(ctx.destination)
        osc2.type = 'triangle'
        osc2.frequency.value = 600
        gain2.gain.setValueAtTime(0.3, ctx.currentTime + 0.05)
        gain2.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + 0.3)
        osc2.start(ctx.currentTime + 0.05)
        osc2.stop(ctx.currentTime + 0.3)
      },
      // Cura grandiosa - envolvente com mais harpas
      heal_large: () => {
        const notes = [523, 659, 784, 1047] // C5, E5, G5, C6
        notes.forEach((freq, i) => {
          const osc = ctx.createOscillator()
          const gain = ctx.createGain()
          osc.connect(gain)
          gain.connect(ctx.destination)
          osc.type = 'sine'
          osc.frequency.value = freq
          gain.gain.setValueAtTime(0.35, ctx.currentTime + i * 0.08)
          gain.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + i * 0.08 + 0.5)
          osc.start(ctx.currentTime + i * 0.08)
          osc.stop(ctx.currentTime + i * 0.08 + 0.5)
        })
      },
      damage: () => {
        const noise = ctx.createBufferSource()
        const buffer = ctx.createBuffer(1, ctx.sampleRate * 0.2, ctx.sampleRate)
        const data = buffer.getChannelData(0)
        for (let i = 0; i < data.length; i++) {
          data[i] = Math.random() * 2 - 1
        }
        noise.buffer = buffer
        const filter = ctx.createBiquadFilter()
        filter.type = 'lowpass'
        filter.frequency.value = 800
        const gain = ctx.createGain()
        noise.connect(filter)
        filter.connect(gain)
        gain.connect(ctx.destination)
        gain.gain.setValueAtTime(0.5, ctx.currentTime)
        gain.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + 0.2)
        noise.start(ctx.currentTime)
      },
      victory: () => {
        const notes = [523, 659, 784, 1047]
        notes.forEach((freq, i) => {
          const osc = ctx.createOscillator()
          const gain = ctx.createGain()
          osc.connect(gain)
          gain.connect(ctx.destination)
          osc.frequency.value = freq
          gain.gain.setValueAtTime(0.2, ctx.currentTime)
          gain.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + 0.15)
          osc.start(ctx.currentTime + i * 0.1)
          osc.stop(ctx.currentTime + i * 0.1 + 0.4)
        })
      }
    }

    if (sounds[type]) {
      const soundFunc = sounds[type]
      soundFunc()
    }
  } catch (err) {
    console.log('Audio context error:', err)
  }
}

export default function Board({ onLogout }) {
  const { state, dispatch } = useContext(GameContext)
  const { language, switchLanguage, t } = useLanguage()
  const { player1, player2, turn, animation, targeting, gameOver, winner, gameLog, tutorialMode, tutorialStep, tutorialHighlights, tutorialMessage } = state

  // Diff the battlefield between commits to fire summon/death/legendary VFX
  // without touching the (pure) reducer. Positions are read straight from the
  // DOM so effects land on the real cards.
  const prevUnitsRef = React.useRef(null)
  React.useLayoutEffect(() => {
    const units = [
      ...player1.field.melee, ...player1.field.ranged,
      ...player2.field.melee, ...player2.field.ranged,
    ]
    const curr = new Map()
    for (const c of units) {
      const el = document.querySelector(`[data-card-id="${c.id}"]`)
      curr.set(c.id, { card: c, rect: el ? el.getBoundingClientRect() : null })
    }
    const prev = prevUnitsRef.current
    prevUnitsRef.current = curr
    if (!prev || gameOver) return

    // Deaths — a unit present last commit is gone now.
    for (const [id, info] of prev) {
      if (curr.has(id) || !info.rect || !info.rect.width) continue
      const cx = info.rect.left + info.rect.width / 2
      const cy = info.rect.top + info.rect.height / 2
      combatFX.death(cx, cy)
      if (info.card.effects?.some(e => e.type === 'DEATHRATTLE')) combatFX.impact(cx, cy, 'strike')
    }

    // Entries — a unit that just hit the battlefield (summon / battlecry).
    for (const [id, info] of curr) {
      if (prev.has(id)) continue
      const faction = id.startsWith('p1_') ? 'luz' : 'trevas'
      const isLegendary = (info.card.rarity || '').toLowerCase() === 'legendary'
      // Re-query after the entrance animation settles for an accurate position.
      setTimeout(() => {
        const el = document.querySelector(`[data-card-id="${id}"]`)
        if (!el) return
        const r = el.getBoundingClientRect()
        const cx = r.left + r.width / 2
        const cy = r.top + r.height / 2
        if (isLegendary) combatFX.legendaryReveal(cx, cy)
        else combatFX.cast(cx, cy, faction)
      }, 240)
    }
  }, [player1, player2, gameOver])

  // Apply tutorial highlight classes
  const getTutorialHighlightClass = (elementType) => {
    if (!tutorialMode || !tutorialHighlights.includes(elementType)) return ''
    return `tutorial-highlight-${elementType}`
  }

  // Check if element is enabled during tutorial
  const isTutorialElementEnabled = (elementType) => {
    if (!tutorialMode) return true

    // Get current step's UI lock settings
    const tutorialSteps = [
      { uiLock: { enabledElements: ['all'], disabledElements: [] } }, // 0: interface_overview
      { uiLock: { enabledElements: ['all'], disabledElements: [] } }, // 1: play_card
      { uiLock: { enabledElements: ['all'], disabledElements: [] } }, // 2: target_selection
      { uiLock: { enabledElements: ['all'], disabledElements: [] } }, // 3: turn_flow
      { uiLock: { enabledElements: ['all'], disabledElements: [] } }, // 4: attacking
      { uiLock: { enabledElements: ['all'], disabledElements: [] } } // 5: reinforcement_attack
    ]

    const currentStep = tutorialSteps[tutorialStep]
    if (!currentStep || !currentStep.uiLock) return true

    const { enabledElements, disabledElements } = currentStep.uiLock

    // If 'all' is disabled, only allow specifically enabled elements
    if (disabledElements.includes('all')) {
      return enabledElements.includes(elementType)
    }

    // If element is explicitly disabled, block it
    if (disabledElements.includes(elementType)) {
      return false
    }

    return true
  }

  const playCard = (card) => {
    if (turn !== 1) return
    playSound('cardPlaySynth')
    dispatch({ type: 'PLAY_CARD', payload: { cardId: card.id, playerKey: 'player1' } })

    // Play heal sound for battlecry heals
    if (card.effects?.some(e => e.effect === 'HEAL_TARGET' && e.type === 'BATTLECRY')) {
      playSound('cleric_attack')  // plays clerigos.wav for healing
    }
  }

  const endTurn = () => {
    if (turn !== 1) return
    dispatch({ type: 'END_TURN' })
  }

  const onPlayerFieldCardClick = (card) => {
    if (turn !== 1) return

    // If currently targeting for hero power, apply hero power with target
    if (targeting.active && targeting.playerUsing === 'player1') {
      dispatch({
        type: 'APPLY_HERO_POWER_WITH_TARGET',
        payload: {
          playerKey: 'player1',
          power: targeting.power,
          targetCardId: card.id,
          targetIsHero: false
        }
      })
      return
    }

    // If currently targeting for cleric healing, select target to heal
    if (state.targeting.healingActive) {
      // Only allow healing own cards or deselect if clicked same
      if (isCardOwner(card.id, 'player1')) {
        dispatch({
          type: 'APPLY_HEAL_WITH_TARGET',
          payload: {
            targetCardId: card.id,
            targetIsHero: false
          }
        })
      }
      return
    }

    if (!card.canAttack) return

    // Check if this is a cleric unit (has healValue)
    if (card.healValue && card.healValue > 0) {
      // Start targeting for healing allies
      dispatch({
        type: 'INITIATE_HEAL_TARGETING',
        payload: {
          healerId: card.id,
          healAmount: card.healValue
        }
      })
      return
    }

    if (!state.selectedCardId) {
      dispatch({ type: 'SELECT_ATTACKER', payload: { cardId: card.id } })

      // Tutorial advancement: advance from play_card step when player selects attacker
      if (tutorialMode && tutorialStep === 1) {
        dispatch({ type: 'ADVANCE_TUTORIAL' })
      }

      return
    }

    if (state.selectedCardId === card.id) {
      dispatch({ type: 'SELECT_ATTACKER', payload: { cardId: null } })
      return
    }

    dispatch({ type: 'SELECT_ATTACKER', payload: { cardId: card.id } })
  }

  const onTargetClick = (target, isHero = false, targetHeroKey = null) => {
    // Handle cleric healing targeting first
    if (state.targeting.healingActive && state.targeting.playerUsing === 'player1') {
      if (!target && !isHero) return

      // Don't heal enemy targets
      if (targetHeroKey !== 'player1' && !target) return
      if (target && !isCardOwner(target.id, 'player1')) return

      // Initiate heal animation
      const healer = [...player1.field.melee, ...player1.field.ranged].find(c => c.id === state.targeting.healerId)
      if (healer) {
        const healerEl = document.querySelector(`[data-card-id="${healer.id}"]`)
        const targetEl = isHero
          ? document.querySelector(`[data-hero="player1"]`)
          : (target ? document.querySelector(`[data-card-id="${target.id}"]`) : null)

        if (healerEl && targetEl) {
          const healerRect = healerEl.getBoundingClientRect()
          const targetRect = targetEl.getBoundingClientRect()

          dispatch({
            type: 'INITIATE_ANIMATION',
            payload: {
              startRect: healerRect,
              endRect: targetRect,
              duration: 1000,
              damage: -state.targeting.healAmount, // negative for heal
              projectile: 'healglow',
              callbackAction: {
                type: 'APPLY_HEAL_WITH_TARGET',
                payload: {
                  targetCardId: isHero ? null : (target ? target.id : null),
                  targetIsHero: isHero
                }
              }
            }
          })
        } else {
          dispatch({
            type: 'APPLY_HEAL_WITH_TARGET',
            payload: {
              targetCardId: isHero ? null : (target ? target.id : null),
              targetIsHero: isHero
            }
          })
        }
      }
      return
    }

    if (targeting.active && targeting.playerUsing === 'player1') {
      handleHeroPowerTarget(target, isHero, targetHeroKey)
      return
    }

    if (turn !== 1) return

    const attackerId = state.selectedCardId
    if (!attackerId) return

    const attacker = [...player1.field.melee, ...player1.field.ranged].find(c => c.id === attackerId)
    if (!attacker || !attacker.canAttack) {
      dispatch({ type: 'SELECT_ATTACKER', payload: { cardId: null } })
      return
    }

    if (!isValidTarget(attacker, target, isHero, targetHeroKey)) {
      return
    }

    // Toca som apropriado baseado no tipo do carta
    switch (attacker.type.name.toLowerCase()) {
      case 'guerreiro':
        playSound('warrior_attack')
        break
      case 'arqueiro':
        playSound('archer_attack')
        break
      case 'clérigo':
        playSound('cleric_attack')
        break
      default:
        playSound('sword_normal')
        break
    }

    processAttack(attacker, target, isHero, targetHeroKey)
  }

  const isValidTarget = (attacker, target, isHero, targetHeroKey) => {
    if (targetHeroKey === 'player1' || (target && isCardOwner(target.id, 'player1'))) {
      return false
    }

    if (attacker.type.lane === 'melee') {
      if (isHero) {
        // MELEE pode atacar hero se não houver nenhuma unidade MELEE inimiga
        return player2.field.melee.length === 0
      } else {
        // MELEE pode atacar MELEE sempre
        if (target && target.type.lane === 'melee') return true
        // MELEE pode atacar RANGED se não houver MELEE inimigo
        if (target && target.type.lane === 'ranged' && player2.field.melee.length === 0) return true
        return false
      }
    }

    if (attacker.type.lane === 'ranged') {
      return true
    }

    return false
  }

  const processAttack = (attacker, target, isHero, targetHeroKey) => {
    // Fire hologram VFX
    director.enqueue(buildAttackEvent(attacker, target, 'luz'))

    const attackerEl = document.querySelector(`[data-card-id="${attacker.id}"]`)
    const damageVal = attacker.attack || 1
    const targetEl = isHero
      ? document.querySelector(`[data-hero="${targetHeroKey}"]`)
      : (target ? document.querySelector(`[data-card-id="${target.id}"]`) : null)

    if (!attackerEl || !targetEl) {
      dispatch({
        type: 'APPLY_ATTACK_DAMAGE',
        payload: {
          attackerId: attacker.id,
          targetId: isHero ? null : (target ? target.id : null),
          targetIsHero: isHero,
          damage: damageVal,
          playerKey: 'player1'
        }
      })
      dispatch({ type: 'SELECT_ATTACKER', payload: { cardId: null } })
      return
    }

    const startRect = attackerEl.getBoundingClientRect()
    const endRect = targetEl.getBoundingClientRect()

    const isMelee = attacker.type.lane === 'melee'
    let animationPayload = {
      startRect,
      endRect,
      duration: isMelee ? 300 : 800, // melee impact lands at the lunge's peak
      damage: damageVal,
      callbackAction: {
        type: 'APPLY_ATTACK_DAMAGE',
        payload: {
          attackerId: attacker.id,
          targetId: isHero ? null : (target ? target.id : null),
          targetIsHero: isHero,
          damage: damageVal,
          playerKey: 'player1'
        }
      }
    }

    // Viewport-space delta between card centres (drives the lunge direction).
    const aRect = attackerEl.getBoundingClientRect()
    const tRect = targetEl.getBoundingClientRect()
    const dx = (tRect.left + tRect.width / 2) - (aRect.left + aRect.width / 2)
    const dy = (tRect.top + tRect.height / 2) - (aRect.top + aRect.height / 2)

    if (isMelee) {
      // Clean GSAP lunge: anticipate → strike toward target → elastic recoil.
      // combatFX paints the slash/impact when AnimationLayer fires (duration=300ms),
      // which lands right at the lunge's peak.
      gsap.timeline({
        onComplete: () => gsap.set(attackerEl, { clearProps: 'transform,zIndex,filter' }),
      })
        .set(attackerEl, { zIndex: 60 })
        .to(attackerEl, { x: -dx * 0.12, y: -dy * 0.12, scale: 1.07, filter: 'brightness(1.2)', duration: 0.1, ease: 'power2.out' })
        .to(attackerEl, { x: dx * 0.55, y: dy * 0.55, scale: 1.0, duration: 0.14, ease: 'power3.in' })
        .to(attackerEl, { x: 0, y: 0, scale: 1, filter: 'brightness(1)', duration: 0.36, ease: 'elastic.out(1, 0.6)' })

      dispatch({ type: 'INITIATE_ANIMATION', payload: animationPayload })
      dispatch({ type: 'SELECT_ATTACKER', payload: { cardId: null } })
    } else {
      // Ranged / caster: pick projectile flavour, quick recoil, combatFX flies it.
      let projectile = 'stone'
      if (attacker.type?.name?.toLowerCase().includes('arqueiro')) projectile = 'arrow'
      if (attacker.type?.name?.toLowerCase().includes('cler')) projectile = 'spark'
      animationPayload.projectile = projectile

      gsap.fromTo(
        attackerEl,
        { scale: 1 },
        {
          scale: 1.06,
          duration: 0.1,
          yoyo: true,
          repeat: 1,
          ease: 'power2.out',
          onComplete: () => gsap.set(attackerEl, { clearProps: 'transform' }),
        }
      )

      dispatch({ type: 'INITIATE_ANIMATION', payload: animationPayload })
      dispatch({ type: 'SELECT_ATTACKER', payload: { cardId: null } })
    }
  }

  const handleHeroPowerTarget = (target, isHero, targetHeroKey) => {
    const { power, playerUsing } = targeting

    if (isHero && targetHeroKey === playerUsing) {
      dispatch({ type: 'CANCEL_TARGETING' })
      return
    }

    // For healing powers, don't allow targeting enemy heroes
    if (power.effect === 'heal_target' && isHero && targetHeroKey !== playerUsing) {
      dispatch({ type: 'CANCEL_TARGETING' })
      return
    }

    // For non-healing powers, don't allow targeting own cards
    if (power.effect !== 'heal_target' && !isHero && target && isCardOwner(target.id, playerUsing)) {
      dispatch({ type: 'CANCEL_TARGETING' })
      return
    }

    // For healing powers, don't allow targeting enemy cards
    if (power.effect === 'heal_target' && !isHero && target && !isCardOwner(target.id, playerUsing)) {
      dispatch({ type: 'CANCEL_TARGETING' })
      return
    }

    playSound('heroPower')
    processHeroPower(power, playerUsing, target, isHero, targetHeroKey)
  }

  const processHeroPower = (power, playerUsing, target, isHero, targetHeroKey) => {
    const heroEl = document.querySelector(`[data-hero="${playerUsing}"]`)
    const damageVal = power.amount || 1
    const targetEl = isHero
      ? document.querySelector(`[data-hero="${targetHeroKey}"]`)
      : (target ? document.querySelector(`[data-card-id="${target.id}"]`) : null)

    if (!heroEl || (!targetEl && !isHero)) {
      dispatch({
        type: 'APPLY_HERO_POWER_WITH_TARGET',
        payload: {
          playerKey: playerUsing,
          power,
          targetCardId: isHero ? null : (target ? target.id : null),
          targetIsHero: isHero
        }
      })
      return
    }

    const startRect = heroEl.getBoundingClientRect()
    const endRect = isHero
      ? document.querySelector(`[data-hero="${targetHeroKey}"]`).getBoundingClientRect()
      : targetEl.getBoundingClientRect()

    // Determine projectile based on power effect
    let projectile = 'spark' // default glowy effect
    if (power.effect === 'damage') projectile = 'fireball'  // red/fire
    if (power.effect === 'heal_target') projectile = 'healglow'  // green healing

    const animationPayload = {
      startRect,
      endRect,
      duration: 800, // Smooth like Hearthstone
      damage: power.effect === 'damage' ? damageVal : null,
      projectile,
      heroPowerEffect: power.effect,
      faction: playerUsing === 'player1' ? 'luz' : 'trevas',
      callbackAction: {
        type: 'APPLY_HERO_POWER_WITH_TARGET',
        payload: {
          playerKey: playerUsing,
          power,
          targetCardId: isHero ? null : (target ? target.id : null),
          targetIsHero: isHero
        }
      }
    }

    dispatch({
      type: 'INITIATE_ANIMATION',
      payload: animationPayload
    })
  }

  const isCardOwner = (cardId, playerKey) => {
    if (!cardId) return false
    const player = state[playerKey]
    return [...player.field.melee, ...player.field.ranged].some(c => c.id === cardId)
  }

  const findOwnerOfCard = (cardId) => {
    if (!cardId) return null
    if (isCardOwner(cardId, 'player1')) return 'player1'
    if (isCardOwner(cardId, 'player2')) return 'player2'
    return null
  }

  const selectedOwner = findOwnerOfCard(state.selectedCardId)

  const isPlayer2HeroTargetable = () => {
    if (targeting.active && targeting.playerUsing === 'player1') return true
    if (state.selectedCardId && selectedOwner === 'player1') {
      const attacker = [...player1.field.melee, ...player1.field.ranged].find(c => c.id === state.selectedCardId)
      if (!attacker) return false

      if (attacker.type.lane === 'ranged') return true
      if (attacker.type.lane === 'melee' && player2.field.melee.length === 0) return true
    }
    return false
  }

  React.useEffect(() => {
    if (gameOver && winner === 'player1') {
      playSound('victory')
    }
  }, [gameOver, winner])

  // Tutorial progression based on real user actions
  React.useEffect(() => {
    if (!tutorialMode) return

    const checkTutorialProgression = () => {
      switch (tutorialStep) {
        case 1: // Play Card - advance when player selects a card to attack
          // Advancement handled when player selects attacker
          break
        case 2: // Target Selection - advance when player performs targeting action
          // Advancement handled by player actions in GameContext
          break
        case 3: // Attacking - advance when an attack has occurred
          // This is handled by the APPLY_ATTACK_DAMAGE action
          break
        case 4: // Turn Flow - advance when turn ends
          // This will be handled by the endTurn function dispatching advance
          break
        case 5: // Reinforcement - no advance needed
          break
      }
    }

    // Check progression on state changes
    checkTutorialProgression()

    const handleAdvanceTutorial = () => {
      dispatch({ type: 'ADVANCE_TUTORIAL' })
    }

    const handleFinishTutorial = () => {
      // Return to login screen when tutorial finishes
      dispatch({ type: 'GO_TO_LOGIN' })
    }

    window.addEventListener('advanceTutorial', handleAdvanceTutorial)
    window.addEventListener('finishTutorial', handleFinishTutorial)
    return () => {
      window.removeEventListener('advanceTutorial', handleAdvanceTutorial)
      window.removeEventListener('finishTutorial', handleFinishTutorial)
    }
  }, [tutorialMode, tutorialStep, player1.field, player2.field, dispatch])

  const handleLanguageSwitch = () => {
    switchLanguage(language === 'pt' ? 'en' : 'pt');
  };

  return (
    <div className="board-container">
      {/* Language Switcher - Only show during tutorial mode */}
      {tutorialMode && (
        <button
          className="language-switcher"
          onClick={handleLanguageSwitch}
          style={{
            position: 'absolute',
            top: '20px',
            right: '20px',
            padding: '8px 16px',
            background: 'rgba(0,0,0,0.7)',
            color: 'white',
            border: '2px solid #f5c06b',
            borderRadius: '8px',
            cursor: 'pointer',
            fontSize: '12px',
            fontWeight: 'bold',
            zIndex: 10000
          }}
        >
          {language === 'pt' ? t('switchToEnglish') : t('switchToPortuguese')}
        </button>
      )}

      <div className="board-root">
      <AmbientFX />
      <div className={`board-section board-top ${getTutorialHighlightClass('battlefield')}`}>
        <div className="hero-area">
          <Hero
            heroKey="player2"
            name={t('gameUI.enemy')}
            hp={player2.hp}
            mana={player2.mana}
            armor={player2.armor}
            image={HERO_IMAGES.PLAYER2}
            onClick={() => onTargetClick(null, true, 'player2')}
            isTargetable={isPlayer2HeroTargetable()}
          />
          <HeroPowerBadge
            powers={player2.heroPowers}
            onClick={(powerId) => dispatch({ type: "HERO_POWER_CLICK", payload: {player: "player2", powerId}})}
            disabledProps={{ disabled: false, mana: 0, hasUsedHeroPower: player2.hasUsedHeroPower }}
          />
          <div className="passive-skills-list">
            {player2.passiveSkills && player2.passiveSkills.map(skillId => {
              const skill = HERO_PASSIVE_OPTIONS.P2.find(s => s.id === skillId);
              return skill ? (
                <div key={skillId} className="passive-skill-item" title={skill.description}>
                  {skill.icon} <span className="passive-skill-name">{skill.name}</span>
                </div>
              ) : null;
            })}
          </div>
        </div>

        <div className="lanes-vertical">
          <BattlefieldLane
            cards={player2.field.ranged}
            laneType="ranged"
            playerKey="player2"
            isOwnerTurn={turn === 2 || turn === 'player2'}
            turnCount={state.turnCount}
            onCardClick={(c) => onTargetClick(c, false, 'player2')}
            selectedCardId={state.selectedCardId}
            selectedOwner={selectedOwner}
            targetingActive={targeting.active && targeting.playerUsing === 'player1'}
          />
          <BattlefieldLane
            cards={player2.field.melee}
            laneType="melee"
            playerKey="player2"
            isOwnerTurn={turn === 2 || turn === 'player2'}
            turnCount={state.turnCount}
            onCardClick={(c) => onTargetClick(c, false, 'player2')}
            selectedCardId={state.selectedCardId}
            selectedOwner={selectedOwner}
            targetingActive={targeting.active && targeting.playerUsing === 'player1'}
          />
        </div>
      </div>

      <div className="board-divider">
        <div className="board-divider-circle">⚔</div>
      </div>

      <div className="board-section board-bottom">
        <div className="lanes-vertical">
          <BattlefieldLane
            cards={player1.field.melee}
            laneType="melee"
            playerKey="player1"
            isOwnerTurn={turn === 1 || turn === 'player1'}
            turnCount={state.turnCount}
            onCardClick={onPlayerFieldCardClick}
            selectedCardId={state.selectedCardId}
            selectedOwner={selectedOwner}
            targetingActive={false}
          />
          <BattlefieldLane
            cards={player1.field.ranged}
            laneType="ranged"
            playerKey="player1"
            isOwnerTurn={turn === 1 || turn === 'player1'}
            turnCount={state.turnCount}
            onCardClick={onPlayerFieldCardClick}
            selectedCardId={state.selectedCardId}
            selectedOwner={selectedOwner}
            targetingActive={false}
          />
        </div>

        <div className={`hero-area ${getTutorialHighlightClass('hero')}`}>
          <Hero
            heroKey="player1"
            name={t('gameUI.player')}
            hp={player1.hp}
            mana={player1.mana}
            armor={player1.armor}
            image={HERO_IMAGES.PLAYER1}
            onClick={() => onTargetClick(null, true, 'player1')}
          />
          <HeroPowerBadge
            powers={player1.heroPowers}
            onClick={(powerId) => dispatch({ type: "HERO_POWER_CLICK", payload: {player: "player1", powerId}})}
            disabledProps={{ mana: player1.mana, hasUsedHeroPower: player1.hasUsedHeroPower }}
          />
          <div className="passive-skills-list">
            {player1.passiveSkills && player1.passiveSkills.map(skillId => {
              const skill = HERO_PASSIVE_OPTIONS.P1.find(s => s.id === skillId);
              return skill ? (
                <div key={skillId} className="passive-skill-item" title={skill.description}>
                  {skill.icon} <span className="passive-skill-name">{skill.name}</span>
                </div>
              ) : null;
            })}
          </div>
        </div>
      </div>

      <div className="hand-row">
        <div className={`hand-slot ${getTutorialHighlightClass('hand')}`}>
          <Hand cards={player1.hand} onPlayCard={playCard} playerMana={player1.mana} />
        </div>

        <div className={`controls ${getTutorialHighlightClass('end-turn')}`}>
          <button className="btn" data-tutorial="end-turn" onClick={endTurn} disabled={turn !== 1}>
            {t('gameUI.endTurn')}
          </button>
        </div>
      </div>

      {targeting.active && targeting.playerUsing === 'player1' && (
        <div className="targeting-overlay">
          <div className="targeting-message">
            {t('targeting.select_target', { powerName: targeting.power?.name })}
            <button className="btn-cancel" onClick={() => dispatch({type: 'CANCEL_TARGETING'})}>
              {t('targeting.cancel')}
            </button>
          </div>
        </div>
      )}

      {targeting.healingActive && targeting.playerUsing === 'player1' && (
        <div className="targeting-overlay">
          <div className="targeting-message">
            {t('targeting.select_heal_target')}
            <button className="btn-cancel" onClick={() => dispatch({type: 'CANCEL_TARGETING'})}>
              {t('targeting.cancel')}
            </button>
          </div>
        </div>
      )}

      <AnimationLayer animation={animation} onComplete={(cb, anim) => {
        try {
          // Play appropriate sound based on animation type
          if (anim?.damage < 0 || anim?.projectile === 'healglow') {
            playSound('cleric_attack')  // plays clerigos.wav for healing
          } else {
            playSound('impact')  // regular impact sound for attacks
          }
          dispatch({ type: 'END_ANIMATION' })
          if (cb) dispatch(cb)
        } catch (err) {
          console.error('Error handling animation callback', err, cb, anim)
          try { dispatch({ type: 'END_ANIMATION' }) } catch (e) { console.error(e) }
        }
      }} />

      {gameOver && <GameOverModal winner={winner} onRestart={() => dispatch({type: 'RESTART_GAME'})} />}
    </div>

    {!tutorialMode && <InstructionsPanel />}
    {!tutorialMode && <GameLog log={gameLog} />}

    {tutorialMode && (
      <ImmersiveTutorial
        isOpen={tutorialMode}
        onClose={onLogout}
        onFinishTutorial={onLogout}
      />
    )}
  </div>
  )
}
