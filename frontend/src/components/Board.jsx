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
import PassiveList from './PassiveList.jsx'
import SurrenderButton from './SurrenderButton.jsx'
import StoryPortrait from './StoryPortrait.jsx'
import LuckOverlay from './LuckOverlay.jsx'
import ClaimVictory from './ClaimVictory.jsx'
import { MusicToggle } from './BackgroundMusic.jsx'
import AnimationLayer from './AnimationLayer.jsx'
import AmbientFX from './AmbientFX.jsx'
import { combatFX } from './CombatFX.jsx'
import ImmersiveTutorial from './ImmersiveTutorial.jsx'
import { HERO_IMAGES } from '../utils/constants.js'
import { RIVAL_CAST } from '../utils/storyScenes.js'
import { director, buildAttackEvent, buildHeroPowerEvent } from '../utils/AnimationDirector.js'
import { attackAnimation, cardElement, healAnimation, heroElement, heroPowerAnimation } from '../utils/combatAnimation.js'
import { cardCost, heroPowerCost, opponentName } from '../utils/helpers.js'
import { MAX_LANE_SIZE, attackObstacle, unitsOf } from '../utils/rules.js'
import warriorSound from '../SoundEffects/guerreiros.wav'
import archerSound from '../SoundEffects/arqueiros.wav'
import clericSound from '../SoundEffects/clerigos.wav'
import '../styles/board-fx.css'

const playFile = (src) => {
  const audio = new Audio(src)
  audio.volume = 0.8
  audio.play().catch(err => console.log('Audio play error:', err))
}

// Sistema de sons MELHORADO
const playSound = (type) => {
  try {
    const sounds = {
      warrior_attack: () => playFile(warriorSound),
      archer_attack: () => playFile(archerSound),
      cleric_attack: () => playFile(clericSound),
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
        const ctx = new AudioContext()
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

// Campo (1200px centralizado) + 320px de log de cada lado: abaixo disso o log
// aberto cobriria as lanes, então ele começa fechado.
const MIN_WIDTH_WITH_LOG = 1840

export default function Board({ onLogout }) {
  const { state, dispatch, online } = useContext(GameContext)
  const { language, switchLanguage, t } = useLanguage()
  const { player1, player2, turn, animation, targeting, gameOver, winner, gameLog, tutorialMode, tutorialStep, tutorialHighlights, tutorialMessage, isMultiplayer, challenge } = state
  const [panel, setPanel] = React.useState(() => window.innerWidth >= MIN_WIDTH_WITH_LOG ? 'log' : null)
  const togglePanel = (name) => setPanel(panel === name ? null : name)

  // Taunt, imunidade e o limite por fileira valem em todos os modos, menos no duelo solo
  const cardRules = isMultiplayer || !!challenge

  // Every move goes through here: online the server decides it, otherwise the reducer does.
  const play = isMultiplayer ? online.send : dispatch

  // A move with an animation: online it is sent right away, otherwise it is applied on impact
  const animate = (animation, move) => {
    if (isMultiplayer) online.send(move, animation)
    else dispatch({ type: 'INITIATE_ANIMATION', payload: { ...animation, callbackAction: move } })
  }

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
    // A card already played can still be clicked while it fades out of the hand
    if (!player1.hand.some(c => c.id === card.id)) return
    if (player1.mana < cardCost(player1, card)) return
    if (cardRules && player1.field[card.type.lane].length >= MAX_LANE_SIZE) {
      online.notify('online.laneFull')
      return
    }

    const healsTarget = card.effects?.find(e => e.effect === 'HEAL_TARGET' && e.type === 'BATTLECRY')
    if (isMultiplayer && healsTarget) {
      // The server needs to know who is healed when the card is played
      dispatch({
        type: 'INITIATE_HEAL_TARGETING',
        payload: { healerId: card.id, healAmount: healsTarget.value, fromHand: true }
      })
      return
    }
    playSound('cardPlaySynth')
    play({ type: 'PLAY_CARD', payload: { cardId: card.id, playerKey: 'player1' } })

    // Play heal sound for battlecry heals
    if (healsTarget) {
      playSound('cleric_attack')  // plays clerigos.wav for healing
    }
  }

  const endTurn = () => {
    if (turn !== 1) return
    if (isMultiplayer && animation.active) return // the result of the attack is not on screen yet
    play({ type: 'END_TURN' })
  }

  const onHeroPowerClick = (powerId) => {
    const power = player1.heroPowers.find(p => p.id === powerId)
    if (isMultiplayer && !power.requiresTarget) {
      play({
        type: 'APPLY_HERO_POWER_WITH_TARGET',
        payload: { playerKey: 'player1', power: { ...power, cost: heroPowerCost(player1, power) } }
      })
    } else {
      dispatch({ type: 'HERO_POWER_CLICK', payload: { player: 'player1', powerId } })
    }
  }

  const onPlayerFieldCardClick = (card) => {
    if (turn !== 1) return

    // Choosing who receives a hero power or a heal
    if (targeting.active || targeting.healingActive) {
      onTargetClick(card, false, 'player1')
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
    // One move at a time: a second one would replace the animation that applies the first
    if (animation.active) return

    // Handle cleric healing targeting first
    if (targeting.healingActive && targeting.playerUsing === 'player1') {
      if (!target && !isHero) return

      // Don't heal enemy targets
      if (targetHeroKey !== 'player1' && !target) return
      if (target && !isCardOwner(target.id, 'player1')) return

      const { healerId, healAmount, fromHand } = targeting
      const heal = {
        type: 'APPLY_HEAL_WITH_TARGET',
        payload: { healerId, healAmount, fromHand, targetCardId: isHero ? null : target.id, targetIsHero: isHero }
      }
      const healerEl = cardElement(healerId)
      const targetEl = isHero ? heroElement('player1') : cardElement(target.id)
      if (healerEl && targetEl) {
        animate(healAnimation(healAmount, healerEl, targetEl), heal)
      } else {
        play(heal)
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

    if (targetHeroKey === 'player1' || (target && isCardOwner(target.id, 'player1'))) return
    const obstacle = attackObstacle(attacker, target, player2, cardRules)
    if (obstacle) {
      online.notify(`online.${obstacle}`)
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

  const processAttack = (attacker, target, isHero, targetHeroKey) => {
    // Fire hologram VFX
    director.enqueue(buildAttackEvent(attacker, target, 'luz'))

    const attackerEl = cardElement(attacker.id)
    const targetEl = isHero ? heroElement(targetHeroKey) : (target ? cardElement(target.id) : null)
    const attack = {
      type: 'APPLY_ATTACK_DAMAGE',
      payload: {
        attackerId: attacker.id,
        targetId: isHero ? null : (target ? target.id : null),
        targetIsHero: isHero,
        damage: attacker.attack || 1,
        playerKey: 'player1'
      }
    }

    if (attackerEl && targetEl) {
      animate(attackAnimation(attacker, attackerEl, targetEl), attack)
    } else {
      play(attack)
    }
    dispatch({ type: 'SELECT_ATTACKER', payload: { cardId: null } })
  }

  const handleHeroPowerTarget = (target, isHero, targetHeroKey) => {
    const { power, playerUsing } = targeting

    // For non-healing powers, don't allow targeting the own hero
    if (power.effect !== 'heal_target' && isHero && targetHeroKey === playerUsing) {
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

    if (cardRules && power.effect === 'damage' && target?.immuneFirstTurn) {
      online.notify('online.immune')
      return
    }

    playSound('heroPower')
    processHeroPower(power, playerUsing, target, isHero, targetHeroKey)
  }

  const processHeroPower = (power, playerUsing, target, isHero, targetHeroKey) => {
    const targetEl = isHero ? heroElement(targetHeroKey) : (target ? cardElement(target.id) : null)
    const usePower = {
      type: 'APPLY_HERO_POWER_WITH_TARGET',
      payload: {
        playerKey: playerUsing,
        power,
        targetCardId: isHero ? null : (target ? target.id : null),
        targetIsHero: isHero
      }
    }

    if (heroElement(playerUsing) && targetEl) {
      animate(heroPowerAnimation(power, playerUsing, targetEl), usePower)
    } else {
      play(usePower)
    }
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
  const choosingTarget = targeting.active || !!targeting.healingActive

  const isPlayer2HeroTargetable = () => {
    if (targeting.active && targeting.playerUsing === 'player1') return true
    if (state.selectedCardId && selectedOwner === 'player1') {
      const attacker = unitsOf(player1).find(c => c.id === state.selectedCardId)
      return !!attacker && !attackObstacle(attacker, null, player2, cardRules)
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
            name={opponentName(state) || t('gameUI.enemy')}
            hp={player2.hp}
            mana={player2.mana}
            armor={player2.armor}
            image={HERO_IMAGES.PLAYER2}
            portrait={challenge?.story && <StoryPortrait who={RIVAL_CAST[challenge.level - 1]} mood="smug" className="hero-img" />}
            onClick={() => onTargetClick(null, true, 'player2')}
            isTargetable={isPlayer2HeroTargetable()}
          />
          <HeroPowerBadge
            powers={player2.heroPowers}
            disabledProps={{ disabled: false, mana: 0, usedHeroPowers: player2.usedHeroPowers }}
          />
          <PassiveList ids={player2.passiveSkills} />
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
            choosingTarget={choosingTarget}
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
            choosingTarget={choosingTarget}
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
            choosingTarget={choosingTarget}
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
            choosingTarget={choosingTarget}
          />
        </div>

        <div className={`hero-area ${getTutorialHighlightClass('hero')}`}>
          <Hero
            heroKey="player1"
            name={challenge?.story ? 'John' : t('gameUI.player')}
            hp={player1.hp}
            mana={player1.mana}
            armor={player1.armor}
            image={HERO_IMAGES.PLAYER1}
            portrait={challenge?.story && <StoryPortrait who="john" className="hero-img" />}
            onClick={() => onTargetClick(null, true, 'player1')}
          />
          <HeroPowerBadge
            powers={player1.heroPowers.map(p => ({ ...p, cost: heroPowerCost(player1, p) }))}
            onClick={onHeroPowerClick}
            disabledProps={{ disabled: turn !== 1, mana: player1.mana, usedHeroPowers: player1.usedHeroPowers }}
          />
          <PassiveList ids={player1.passiveSkills} />
        </div>
      </div>

      <div className="hand-row">
        <div className={`hand-slot ${getTutorialHighlightClass('hand')}`}>
          <Hand cards={player1.hand.map(c => ({ ...c, mana: cardCost(player1, c) }))} onPlayCard={playCard} playerMana={player1.mana} />
        </div>

        <div className={`controls ${getTutorialHighlightClass('end-turn')}`}>
          <button className="btn" data-tutorial="end-turn" onClick={endTurn} disabled={turn !== 1}>
            {isMultiplayer && turn !== 1
              ? t('online.opponentTurn', { name: state.opponentName })
              : t('gameUI.endTurn')}
          </button>
          {/* Sem a classe btn: o tutorial destaca `.controls .btn` */}
          <div className="board-tools">
            <MusicToggle className="board-tool" />
            {!tutorialMode && (
              <>
                <button type="button" className="board-tool" onClick={() => togglePanel('help')}
                  aria-expanded={panel === 'help'} aria-label={t('instructions.title')} title={t('instructions.title')}>
                  📖
                </button>
                <button type="button" className="board-tool" onClick={() => togglePanel('log')}
                  aria-expanded={panel === 'log'} aria-label={t('gamelog.title')} title={t('gamelog.title')}>
                  📜
                </button>
                {!gameOver && (
                  <SurrenderButton className="board-tool board-tool-surrender">
                    🏳️ <span>{t('gameUI.surrender')}</span>
                  </SurrenderButton>
                )}
              </>
            )}
          </div>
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

      {(online.notice || online.sending) && (
        <div className={`online-notice ${online.notice ? '' : 'sending'}`} role="status">
          {t(online.notice || 'online.sending')}
        </div>
      )}

      <ClaimVictory waiting={turn !== 1} />
      {state.luck && <LuckOverlay {...state.luck} rival={opponentName(state)} />}

      <AnimationLayer animation={animation} onComplete={(cb, anim) => {
        try {
          // Play appropriate sound based on animation type
          if (anim?.damage < 0 || anim?.projectile === 'healglow') {
            playSound('cleric_attack')  // plays clerigos.wav for healing
          } else {
            playSound('impact')  // regular impact sound for attacks
          }
          dispatch({ type: 'END_ANIMATION' })
          if (cb) play(cb)
        } catch (err) {
          console.error('Error handling animation callback', err, cb, anim)
          try { dispatch({ type: 'END_ANIMATION' }) } catch (e) { console.error(e) }
        }
      }} />

      {gameOver && (
        <GameOverModal
          winner={winner}
          challenge={challenge}
          challengeResult={state.challengeResult}
          rankChange={state.ranked ? state.rankChange ?? 0 : null}
          onRanked={() => dispatch({type: 'GO_TO_RANKED'})}
          onRestart={() => dispatch({type: 'RESTART_GAME'})}
          onChallenge={() => dispatch({type: 'GO_TO_CHALLENGE'})}
        />
      )}
    </div>

    {!tutorialMode && panel === 'help' && <InstructionsPanel onClose={() => setPanel(null)} />}
    {!tutorialMode && panel === 'log' && <GameLog log={gameLog} onClose={() => setPanel(null)} />}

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
