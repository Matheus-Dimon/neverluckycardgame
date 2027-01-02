import React, { useContext } from 'react'
import Hero from './Hero'
import { BoardFX } from './CosmeticFX'
import BattlefieldLane from './BattlefieldLane'
import EngineField, { StandInLane, useEngineField } from './EngineField.jsx'
import Hand from './Hand'
import { GameContext } from '../context/GameContext.jsx'
import { useLanguage } from '../context/LanguageContext'
import HeroPowerBadge from './HeroPowerBadge.jsx'
import GameOverModal from './GameOverModal.jsx'
import InstructionsPanel from './InstructionsPanel.jsx'
import GameLog from './GameLog.jsx'
import PassiveList from './PassiveList.jsx'
import SurrenderButton from './SurrenderButton.jsx'
import { Portrait } from './PixelArt.jsx'
import { skinPortrait } from '../utils/cosmeticLook.js'
import { spellFX } from './SpellFX.js'
import LuckOverlay from './LuckOverlay.jsx'
import ClaimVictory from './ClaimVictory.jsx'
import { SoundToggle } from './BackgroundMusic.jsx'
import Icon from './icons.jsx'
import LanguageButton from './LanguageButton.jsx'
import AnimationLayer from './AnimationLayer.jsx'
import AmbientFX from './AmbientFX.jsx'
import { HERO_IMAGES, healPower, heroOf } from '../utils/constants.js'
import { rivalIn } from '../utils/rivals.js'
import { attackAnimation, cardElement, healAnimation, heroElement, heroPowerAnimation } from '../utils/combatAnimation.js'
import { cardCost, heroPowerCost, opponentName, spellPower } from '../utils/helpers.js'
import { MAX_LANE_SIZE, POWERS_WITH_DAMAGE, attackObstacle, canRevive, spellTargets, unitsOf } from '../utils/rules.js'
import { isSpell, spellTarget } from '../utils/cards.js'
import { sfx } from '../utils/sfx.js'
import useMatchSounds from '../hooks/useMatchSounds.js'
import useBoardFX from '../hooks/useBoardFX.js'
import useMatchVoices from '../hooks/useMatchVoices.js'
import SpeechLayer from './SpeechLayer.jsx'
import useMatchLooks from '../hooks/useMatchLooks.js'
import { holograms, useHolograms } from '../holograms/index.js'
import HeroStage, { NOBODY } from './HeroStage.jsx'
import EmotePanel from './EmotePanel.jsx'
import { emotes } from '../utils/emotes.js'
import TurnTimer from './TurnTimer.jsx'
import HoloNotice from './HoloNotice.jsx'
import NextDraws from './NextDraws.jsx'
import { BACK_PRIORITY, useBackHandler } from '../native/backButton.js'
import '../styles/board.css'
import '../styles/combat.css'
import '../styles/board-phone.css' // (the last: it has the final word on a small screen)

// Campo (1200px centralizado) + 320px de log de cada lado: abaixo disso o log
// aberto cobriria as lanes, então ele começa fechado.
const MIN_WIDTH_WITH_LOG = 1840

export default function Board({ onLogout }) {
  const { state, dispatch, online } = useContext(GameContext)
  const { t, tr, language } = useLanguage()
  const { player1, player2, turn, animation, targeting, gameOver, winner, gameLog, tutorialMode, tutorialStep, tutorialHighlights, tutorialMessage, isMultiplayer, challenge } = state
  const [panel, setPanel] = React.useState(() => window.innerWidth >= MIN_WIDTH_WITH_LOG ? 'log' : null)
  useMatchVoices(state) // first: what killed whom is known before the lanes render
  useMatchSounds(state)
  useBoardFX(state)

  // In the Story it is John who fights, whoever lent him the power
  const myHero = heroOf(player1.hero)
  const myPortrait = challenge?.story ? 'john' : myHero?.portrait
  const theirPortrait = challenge ? rivalIn(challenge).portrait : heroOf(player2.hero)?.portrait

  // What each side wears: only looks, read once per match, never by the rules
  const looks = useMatchLooks(state, language)
  // The light of each side's look on its powers (in the Story, John wears none)
  const mySkin = challenge?.story ? null : looks.mine.skin
  const myWeapon = challenge?.story ? null : looks.mine.weapon
  React.useEffect(() => {
    spellFX.setLook('player1', mySkin, looks.myRarity)
    spellFX.setLook('player2', looks.theirs.skin, looks.theirRarity)
    return () => { spellFX.setLook('player1', null); spellFX.setLook('player2', null) }
  }, [mySkin, looks.myRarity, looks.theirs.skin, looks.theirRarity])
  // The 3D holograms over the units: what each side wears gives them their light and their effects
  // (none of them while the engine draws the field: its figures are its own)
  const engine = useEngineField()
  const holoOn = useHolograms(!engine.on)
  React.useEffect(() => {
    holograms.setLooks({
      mine: { skin: mySkin, weapon: myWeapon, frame: looks.mine.frame || null },
      theirs: { skin: looks.theirs.skin || null, weapon: looks.theirs.weapon || null, frame: looks.theirs.frame || null },
    })
  }, [mySkin, myWeapon, looks.mine.frame, looks.theirs.skin, looks.theirs.weapon, looks.theirs.frame])
  // The units in the hand get their holograms ready while nothing happens
  const handKey = player1.hand.map(c => c.id).join(',')
  React.useEffect(() => {
    const timer = setTimeout(() => holograms.prefetch(handKey.split(',').filter(Boolean)), 1500)
    return () => clearTimeout(timer)
  }, [handKey])
  // The other player's emotes, unless this one asked not to see them
  React.useEffect(() => {
    emotes.clear()
    const stop = emotes.onReceive(({ gameId, itemId }) => {
      if (isMultiplayer && gameId === state.gameId && !emotes.muted) emotes.show('player2', itemId)
    })
    return () => { stop(); emotes.clear() }
  }, [isMultiplayer, state.gameId])
  const pileLabels = { deck: t('cosmetics.deckPile'), hand: t('cosmetics.handPile') }

  // Why a move is not allowed
  const refuse = (reason) => {
    sfx.play({ taunt: 'taunt', immune: 'immune' }[reason] || 'error')
    online.notify(`online.${reason}`)
  }

  const togglePanel = (name) => setPanel(panel === name ? null : name)

  // Android's back button first cancels a target being chosen, then closes help or the log;
  // only after that does it reach the screen, which asks before leaving the match.
  useBackHandler(() => {
    if (targeting.active || targeting.healingActive) {
      dispatch({ type: 'CANCEL_TARGETING' })
      return true
    }
    if (panel) {
      setPanel(null)
      return true
    }
    return false
  }, BACK_PRIORITY.MATCH)

  // Taunt, imunidade e o limite por fileira valem em todos os modos, menos no duelo solo
  const cardRules = isMultiplayer || !!challenge

  // Every move goes through here: online the server decides it, otherwise the reducer does.
  const play = isMultiplayer ? online.send : dispatch

  // A move with an animation: online it is sent right away, otherwise it is applied on impact
  const animate = (animation, move) => {
    if (isMultiplayer) online.send(move, animation)
    else dispatch({ type: 'INITIATE_ANIMATION', payload: { ...animation, callbackAction: move } })
  }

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
    // A move still on its way (a spell resolving, an attack landing): the card waits for it
    if (animation.active) return
    // A card already played can still be clicked while it fades out of the hand
    if (!player1.hand.some(c => c.id === card.id)) return
    if (player1.mana < cardCost(player1, card)) {
      sfx.play('error')
      return
    }
    if (isSpell(card)) {
      castSpell(card)
      return
    }
    if (cardRules && player1.field[card.type.lane].length >= MAX_LANE_SIZE) {
      refuse('laneFull')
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
    play({ type: 'PLAY_CARD', payload: { cardId: card.id, playerKey: 'player1' } })
  }

  /**
   * A spell from the hand: at once if it is aimed at nobody, otherwise the board waits for its target
   * as it does for a hero power (`power.spellCardId` tells them apart).
   */
  const castSpell = (card) => {
    const aim = spellTarget(card)
    if (!aim) {
      play({ type: 'PLAY_CARD', payload: { cardId: card.id, playerKey: 'player1' } })
      return
    }
    if (!spellTargets(state, 'player1', aim, card).length) {
      refuse('noTarget')
      return
    }
    const damage = card.effects.find(e => ['SPELL_DAMAGE', 'SPELL_STRIKE', 'SPELL_FREEZE'].includes(e.effect))
    const healing = card.effects.find(e => e.effect === 'SPELL_HEAL')
    dispatch({
      type: 'AIM_SPELL',
      payload: {
        id: card.id, spellCardId: card.id, name: card.name, aim,
        side: aim.startsWith('ally') ? 'ally' : 'enemy',
        unitsOnly: aim !== 'ally' && aim !== 'enemy',
        // How it looks on its way (see heroPowerAnimation)
        effect: healing ? 'heal_target' : damage ? 'damage' : aim.startsWith('ally') ? 'spell_bless' : 'spell_curse',
        amount: damage ? damage.value + spellPower(player1) : healing?.value,
      }
    })
  }

  const endTurn = () => {
    if (turn !== 1) return
    if (animation.active) return // the result of the attack is not on screen yet
    // An attack, heal or hero power still waiting for its target ends with the turn
    if (targeting.active || targeting.healingActive) dispatch({ type: 'CANCEL_TARGETING' })
    if (state.selectedCardId) dispatch({ type: 'SELECT_ATTACKER', payload: { cardId: null } })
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
    // Nothing is aimed in the rival's turn, not even what was left waiting from one's own
    if (turn !== 1) return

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
    const obstacle = attackObstacle(attacker, target, player2, state)
    if (obstacle) {
      refuse(obstacle)
      return
    }

    processAttack(attacker, target, isHero, targetHeroKey)
  }

  const processAttack = (attacker, target, isHero, targetHeroKey) => {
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
      animate(attackAnimation(attacker, attackerEl, targetEl, isHero ? state[targetHeroKey] : target), attack)
    } else {
      play(attack)
    }
    dispatch({ type: 'SELECT_ATTACKER', payload: { cardId: null } })
  }

  const handleHeroPowerTarget = (target, isHero, targetHeroKey) => {
    const { power, playerUsing } = targeting

    // A spell: only who its target allows (an immune unit, a cleric for a weapon...)
    if (power.spellCardId) {
      // Already cast (or gone): nothing more to aim
      if (!state[playerUsing].hand.some(c => c.id === power.spellCardId)) {
        dispatch({ type: 'CANCEL_TARGETING' })
        return
      }
      const spell = state[playerUsing].hand.find(c => c.id === power.spellCardId)
      const allowed = spellTargets(state, playerUsing, power.aim, spell)
        .some(option => isHero ? option.hero === targetHeroKey : option.cardId === target?.id)
      if (!allowed) {
        refuse(target?.immuneFirstTurn ? 'immune' : 'badTarget')
        return
      }
      processHeroPower(power, playerUsing, [isHero ? { isHero, heroKey: targetHeroKey } : { cardId: target.id }])
      return
    }

    // A power that helps: Cura Divina, Bênção de Batalha
    if (power.side === 'ally') {
      if (isHero ? targetHeroKey !== playerUsing || power.unitsOnly : !isCardOwner(target.id, playerUsing)) {
        dispatch({ type: 'CANCEL_TARGETING' })
        return
      }
      processHeroPower(power, playerUsing, [isHero ? { isHero, heroKey: targetHeroKey } : { cardId: target.id }])
      return
    }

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

    if (isHero && power.unitsOnly) {
      refuse('unitsOnly')
      return
    }

    if (cardRules && (POWERS_WITH_DAMAGE.includes(power.effect) || power.effect === 'destroy') && target?.immuneFirstTurn) {
      refuse('immune')
      return
    }

    const picked = isHero ? { isHero, heroKey: targetHeroKey } : { cardId: target.id }
    if (power.targets !== 2) {
      processHeroPower(power, playerUsing, [picked])
      return
    }

    const { firstTarget } = targeting
    if (firstTarget && firstTarget.cardId === picked.cardId) { // the same one again: undoes it
      dispatch({ type: 'PICK_FIRST_TARGET', payload: null })
      return
    }
    // With nobody but the hero to hit, there is no second target to wait for
    const hasAnother = !isHero || unitsOf(player2).some(c => !(cardRules && c.immuneFirstTurn))
    if (!firstTarget && hasAnother) {
      sfx.play('select')
      dispatch({ type: 'PICK_FIRST_TARGET', payload: picked })
      return
    }
    processHeroPower(power, playerUsing, [firstTarget, picked].filter(Boolean))
  }

  // targets: one or two of { cardId } or { isHero, heroKey }
  const processHeroPower = (power, playerUsing, targets) => {
    const [firstEl, secondEl] = targets.map(({ isHero, heroKey, cardId }) => isHero ? heroElement(heroKey) : cardElement(cardId))
    const [first, second] = targets.filter(target => !target.isHero)
    const targetIsHero = targets.some(target => target.isHero)
    const usePower = power.spellCardId ? {
      type: 'PLAY_CARD',
      payload: { cardId: power.spellCardId, playerKey: playerUsing, targetCardId: first?.cardId ?? null, targetIsHero }
    } : {
      type: 'APPLY_HERO_POWER_WITH_TARGET',
      payload: {
        playerKey: playerUsing,
        power,
        targetCardId: first?.cardId ?? null,
        targetIsHero,
        secondTargetId: second?.cardId ?? null
      }
    }

    if (heroElement(playerUsing) && firstEl) {
      animate(heroPowerAnimation(power, playerUsing, firstEl, secondEl), usePower)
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
    if (targeting.active && targeting.playerUsing === 'player1') {
      return !targeting.power.unitsOnly && targeting.power.effect !== 'heal_target' && targeting.power.side !== 'ally'
    }
    if (state.selectedCardId && selectedOwner === 'player1') {
      const attacker = unitsOf(player1).find(c => c.id === state.selectedCardId)
      return !!attacker && !attackObstacle(attacker, null, player2, state)
    }
    return false
  }

  // The field drawn by the engine: who is picked there is clicked as on a card, and the rules are here
  const pickOnField = ({ card, owner, hero }) => {
    if (hero) onTargetClick(null, true, hero)
    else if (owner === 'player1') onPlayerFieldCardClick(card)
    else onTargetClick(card, false, 'player2')
  }
  const engineLooks = {
    mine: { skin: mySkin, weapon: myWeapon, frame: looks.mine.frame || null, board: looks.mine.board || null },
    theirs: { skin: looks.theirs.skin || null, weapon: looks.theirs.weapon || null, frame: looks.theirs.frame || null, board: looks.theirs.board || null },
  }
  const myFigure = challenge?.story ? myPortrait : skinPortrait(looks.mine.skin, myPortrait)
  const theirFigure = skinPortrait(looks.theirs.skin, theirPortrait)
  const Lane = engine.on ? StandInLane : BattlefieldLane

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

  return (
    <div className="board-container">
      {/* Language Switcher - Only show during tutorial mode */}
      {tutorialMode && <LanguageButton className="corner-top" />}

      <div className="board-root" data-turn={turn === 1 ? 'mine' : 'theirs'} data-holo={holoOn ? 'on' : undefined} data-field={engine.on ? 'engine' : undefined}>
      {engine.on
        ? <EngineField state={state} looks={engineLooks} portraits={{ mine: myFigure || NOBODY.player1, theirs: theirFigure || NOBODY.player2 }} onPick={pickOnField} onFail={engine.fail} />
        : <AmbientFX />}
      {!tutorialMode && !gameOver && <NextDraws player={player1} />}
      <div className={`board-section board-top ${getTutorialHighlightClass('battlefield')}`}
        data-board={looks.theirs.board || undefined} data-frame={looks.theirs.frame || undefined}>
        {!engine.on && <BoardFX board={looks.theirs.board} />}
        <div className="hero-area">
          <Hero
            heroKey="player2"
            name={opponentName(state, tr) || t('gameUI.enemy')}
            hp={player2.hp}
            mana={player2.mana}
            armor={player2.armor}
            image={HERO_IMAGES.PLAYER2}
            portrait={theirPortrait && <Portrait who={skinPortrait(looks.theirs.skin, theirPortrait)} mood="smug" face className="hero-img" />}
            look={looks.theirs}
            rarity={looks.theirRarity}
            titleText={looks.theirTitle}
            badgeText={looks.theirBadge}
            deckCount={player2.deckSize ?? player2.deck?.length}
            handCount={player2.handSize ?? player2.hand?.length}
            labels={pileLabels}
            onClick={() => onTargetClick(null, true, 'player2')}
            isTargetable={isPlayer2HeroTargetable()}
            isPicked={!!targeting.firstTarget?.isHero}
          />
          <HeroPowerBadge
            powers={player2.heroPowers}
            disabledProps={{ disabled: false, mana: 0, usedHeroPowers: player2.usedHeroPowers }}
          />
          <PassiveList ids={player2.passiveSkills} />
        </div>

        <div className="field-row">
          <HeroStage playerKey="player2" hp={player2.hp} onClick={() => onTargetClick(null, true, 'player2')} isTargetable={isPlayer2HeroTargetable()}
            portrait={theirFigure} />
        <div className="lanes-vertical">
          <Lane
            cards={player2.field.ranged}
            laneType="ranged"
            playerKey="player2"
            healBonus={healPower(player2)}
            isOwnerTurn={turn === 2 || turn === 'player2'}
            turnCount={state.turnCount}
            onCardClick={(c) => onTargetClick(c, false, 'player2')}
            selectedCardId={targeting.firstTarget?.cardId || state.selectedCardId}
            selectedOwner={selectedOwner}
            choosingTarget={choosingTarget}
          />
          <Lane
            cards={player2.field.melee}
            laneType="melee"
            playerKey="player2"
            healBonus={healPower(player2)}
            isOwnerTurn={turn === 2 || turn === 'player2'}
            turnCount={state.turnCount}
            onCardClick={(c) => onTargetClick(c, false, 'player2')}
            selectedCardId={targeting.firstTarget?.cardId || state.selectedCardId}
            selectedOwner={selectedOwner}
            choosingTarget={choosingTarget}
          />
        </div>
        </div>
      </div>

      <div className="board-divider">
        <div className="board-divider-circle"><Icon name="swords" /></div>
      </div>

      <div className="board-section board-bottom" data-board={looks.mine.board || undefined} data-frame={looks.mine.frame || undefined}>
        {!engine.on && <BoardFX board={looks.mine.board} />}
        <div className="field-row">
          <HeroStage playerKey="player1" hp={player1.hp} onClick={() => onTargetClick(null, true, 'player1')}
            portrait={myFigure} />
        <div className="lanes-vertical">
          <Lane
            cards={player1.field.melee}
            laneType="melee"
            playerKey="player1"
            healBonus={healPower(player1)}
            isOwnerTurn={turn === 1 || turn === 'player1'}
            turnCount={state.turnCount}
            onCardClick={onPlayerFieldCardClick}
            selectedCardId={state.selectedCardId}
            selectedOwner={selectedOwner}
            choosingTarget={choosingTarget}
          />
          <Lane
            cards={player1.field.ranged}
            laneType="ranged"
            playerKey="player1"
            healBonus={healPower(player1)}
            isOwnerTurn={turn === 1 || turn === 'player1'}
            turnCount={state.turnCount}
            onCardClick={onPlayerFieldCardClick}
            selectedCardId={state.selectedCardId}
            selectedOwner={selectedOwner}
            choosingTarget={choosingTarget}
          />
        </div>
        </div>

        <div className={`hero-area ${getTutorialHighlightClass('hero')}`}>
          <Hero
            heroKey="player1"
            name={challenge?.story ? 'John' : tr(myHero?.name) || t('gameUI.player')}
            hp={player1.hp}
            mana={player1.mana}
            armor={player1.armor}
            image={HERO_IMAGES.PLAYER1}
            portrait={myPortrait && <Portrait who={challenge?.story ? myPortrait : skinPortrait(looks.mine.skin, myPortrait)} face className="hero-img" />}
            look={challenge?.story ? { ...looks.mine, skin: null } : looks.mine}
            rarity={challenge?.story ? null : looks.myRarity}
            titleText={looks.myTitle}
            badgeText={looks.myBadge}
            deckCount={player1.deckSize ?? player1.deck?.length}
            labels={pileLabels}
            onClick={() => onTargetClick(null, true, 'player1')}
          />
          <HeroPowerBadge
            powers={player1.heroPowers.map(p => ({ ...p, cost: heroPowerCost(player1, p) }))}
            onClick={onHeroPowerClick}
            disabledProps={{ disabled: turn !== 1, mana: player1.mana, usedHeroPowers: player1.usedHeroPowers,
              // Online the graveyard stays on the server, which refuses it without spending anything
              blocked: (power) => power.effect === 'revive_last' && !isMultiplayer && !canRevive(player1) }}
          />
          <PassiveList ids={player1.passiveSkills} />
        </div>
      </div>

      <div className="hand-row" data-frame={looks.mine.frame || undefined}>
        <div className={`hand-slot ${getTutorialHighlightClass('hand')}`}>
          <Hand
            cards={player1.hand.map(c => ({ ...c, printedMana: c.printedMana ?? c.mana, mana: cardCost(player1, c) }))}
            onPlayCard={playCard}
            playerMana={player1.mana}
            aimingId={targeting.power?.spellCardId}
          />
        </div>

        <div className={`controls ${getTutorialHighlightClass('end-turn')}`}>
          <HoloNotice />
          {isMultiplayer && !gameOver && <TurnTimer endsAt={state.turnEndsAt} total={state.turnSeconds} mine={turn === 1} />}
          <button className="btn end-turn" data-tutorial="end-turn" data-sfx="none" onClick={endTurn} disabled={turn !== 1}>
            {isMultiplayer && turn !== 1
              ? t('online.opponentTurn', { name: state.opponentName })
              : t('gameUI.endTurn')}
          </button>
          <div className="board-tools">
            <SoundToggle />
            {!tutorialMode && (
              <>
                <button type="button" className="btn btn-tool" onClick={() => togglePanel('help')}
                  aria-expanded={panel === 'help'} aria-label={t('instructions.title')} title={t('instructions.title')}>
                  <Icon name="book" />
                </button>
                <button type="button" className="btn btn-tool" data-sfx="page" onClick={() => togglePanel('log')}
                  aria-expanded={panel === 'log'} aria-label={t('gamelog.title')} title={t('gamelog.title')}>
                  <Icon name="scroll" />
                </button>
                {!gameOver && (
                  <button type="button" className="btn btn-tool" onClick={() => togglePanel('emotes')}
                    aria-expanded={panel === 'emotes'} aria-label={t('emotes.title')} title={t('emotes.title')}>
                    <Icon name="mask" />
                  </button>
                )}
                {!gameOver && (
                  <SurrenderButton className="btn btn-tool btn-danger board-tool-surrender">
                    <Icon name="flag" /><span>{t('gameUI.surrender')}</span>
                  </SurrenderButton>
                )}
              </>
            )}
          </div>
        </div>
      </div>

      {targeting.active && targeting.playerUsing === 'player1' && (
        <div className="targeting-overlay">
          <div className="targeting-message panel">
            {t(`targeting.${targeting.power.targets !== 2 ? 'select_target' : targeting.firstTarget ? 'select_second' : 'select_first'}`, { powerName: tr(targeting.power.name) })}
            <button className="btn btn-small btn-danger" data-sfx="back" onClick={() => dispatch({type: 'CANCEL_TARGETING'})}>
              {t('targeting.cancel')}
            </button>
          </div>
        </div>
      )}

      {targeting.healingActive && targeting.playerUsing === 'player1' && (
        <div className="targeting-overlay">
          <div className="targeting-message panel">
            {t('targeting.select_heal_target')}
            <button className="btn btn-small btn-danger" data-sfx="back" onClick={() => dispatch({type: 'CANCEL_TARGETING'})}>
              {t('targeting.cancel')}
            </button>
          </div>
        </div>
      )}

      {(online.notice || online.sending) && (
        <div className={`online-notice panel ${online.notice ? '' : 'sending'}`} role="status">
          {t(online.notice || 'online.sending')}
        </div>
      )}

      <ClaimVictory waiting={turn !== 1} />
      {state.luck && <LuckOverlay {...state.luck} rival={opponentName(state, tr)} />}

      <SpeechLayer names={{ player1: challenge?.story ? 'John' : tr(myHero?.name), player2: opponentName(state, tr) }} />
      <AnimationLayer animation={animation} onComplete={(cb, anim) => {
        try {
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
          hero={challenge?.story ? myPortrait : skinPortrait(looks.mine.skin, myPortrait)}
          legendary={!challenge?.story && looks.myRarity === 'LEGENDARY'}
          rankChange={state.ranked ? state.rankChange ?? 0 : null}
          onRanked={() => dispatch({type: 'GO_TO_RANKED'})}
          onRestart={() => dispatch({type: 'RESTART_GAME'})}
          onChallenge={() => dispatch({type: 'GO_TO_CHALLENGE'})}
        />
      )}
    </div>

    {!tutorialMode && panel === 'help' && <InstructionsPanel onClose={() => setPanel(null)} />}
    {!tutorialMode && !gameOver && panel === 'emotes' && <EmotePanel gameId={isMultiplayer ? state.gameId : null} onClose={() => setPanel(null)} />}
    {!tutorialMode && panel === 'log' && <GameLog log={gameLog} onClose={() => setPanel(null)} />}
  </div>
  )
}
