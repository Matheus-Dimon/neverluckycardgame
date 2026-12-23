import { CARD_EFFECTS, CARD_OPTIONS, HEROES, heroOf, HERO_POWER_OPTIONS, UNIT_TYPES } from './constants.js'
import { TOKENS } from './cards.js'
import { opponentAnimation } from './combatAnimation.js'
import { unitsOf } from './rules.js'
import { boostPower, decodeBuild, signaturePower, talentStats } from './talents.js'

// The tokens too: a summoned soldier is not in either deck, and without its entry it has no picture
const ALL_CARDS = [...CARD_OPTIONS.P1, ...CARD_OPTIONS.P2, TOKENS.P1, TOKENS.P2]
const ALL_HERO_POWERS = [...HERO_POWER_OPTIONS.P1, ...HERO_POWER_OPTIONS.P2, ...HEROES.flatMap(hero => [hero.power, hero.altPower, ...hero.specials])]
const SETUP_PHASES = ['PASSIVE_SKILLS', 'SETUP', 'HERO_POWER_OPTIONS', 'TURN_CHOICE']

const findPower = (powerId) => ALL_HERO_POWERS.find(p => p.id === powerId)

// The server only sends what changes during a match: the picture, the name, the voice, the unit
// type and the details of each effect come from the local catalog.
const convertCard = (card) => {
  const local = ALL_CARDS.find(c => c.id === card.cardId)
  // A spell's effect (what it does and to whom) is in the catalog; the server sends only its name
  const spell = local?.kind === 'spell'
  return {
    ...card,
    kind: local?.kind,
    id: card.uniqueId,
    name: local?.name ?? card.name,
    flavor: local?.flavor,
    voice: local?.voice,
    image: local?.image,
    type: UNIT_TYPES[card.unitType],
    effects: spell ? local.effects : (card.effects || []).map(id => CARD_EFFECTS[id]).filter(Boolean)
  }
}

function convertPlayerState(backendState) {
  const hero = heroOf(backendState.hero) // none in a match from before there were heroes
  // The talents arrive as the server keeps them (["w_hide:3", ...]); they decide the hero's own power
  const build = decodeBuild(backendState.talents)
  const talents = talentStats(hero?.id, build)
  const signature = hero ? signaturePower(hero.id, build) : null
  return {
    hero: hero?.id ?? null,
    hp: backendState.hp,
    mana: backendState.mana,
    maxMana: backendState.maxMana,
    armor: backendState.armor,
    hand: (backendState.hand || []).map(convertCard),
    deck: (backendState.deck || []).map(convertCard),
    // The server sends only how many: the opponent's hand and every deck are not shown
    handSize: backendState.handSize ?? null,
    deckSize: backendState.deckSize ?? null,
    // Only of the player's own deck: the ids of the cards left, in the order they will be drawn
    nextDraws: backendState.nextDraws ?? null,
    field: {
      melee: (backendState.meleeField || []).map(convertCard),
      ranged: (backendState.rangedField || []).map(convertCard)
    },
    heroPowers: [signature, ...(backendState.heroPowers || []).map(findPower)].filter(Boolean).map(power => boostPower(power, talents)),
    talents,
    usedHeroPowers: backendState.usedHeroPowers || [],
    passiveSkills: backendState.passiveSkills || []
  }
}

/** Goes into an online match, be it new or one the player had left. */
export const openMatch = (game) => ({
  type: 'LOAD_MULTIPLAYER_GAME',
  payload: {
    gameData: game,
    playerKey: game.player2Id === Number(localStorage.getItem('userId')) ? 'player2' : 'player1'
  }
})

/**
 * Backend game → frontend state. Whoever is looking at the screen is always player1 and plays
 * in turn 1, as in the solo mode; `playerKey` says who that is for the server.
 */
export function multiplayerView(game, playerKey) {
  const isPlayer1 = playerKey === 'player1'
  const me = isPlayer1 ? game.player1State : game.player2State
  const opponent = isPlayer1 ? game.player2State : game.player1State
  const toLocal = (serverKey) => serverKey === playerKey ? 'player1' : 'player2'
  const inSetup = SETUP_PHASES.includes(game.gamePhase) && !game.gameOver

  return {
    gameId: game.id,
    revision: game.revision,
    player1: convertPlayerState(me),
    player2: convertPlayerState(opponent),
    opponentName: isPlayer1 ? game.player2Username : game.player1Username,
    gamePhase: inSetup ? game.gamePhase : 'PLAYING',
    turn: game.turn && toLocal(game.turn.toLowerCase()) === 'player2' ? 2 : 1,
    turnCount: game.turnCount || 1,
    // When the turn ends, on this device's clock: the server sends its own clock too, which may differ
    turnEndsAt: game.turnEndsAt ? Date.now() + (game.turnEndsAt - (game.serverTime ?? Date.now())) : null,
    turnSeconds: game.turnSeconds || 40,
    gameOver: game.gameOver || false,
    winner: game.winner ? toLocal(game.winner) : null,
    isMultiplayer: true,
    ranked: !!game.ranked,
    rankChange: (isPlayer1 ? game.player1RankChange : game.player2RankChange) ?? null, // once it is over
    wantsFirst: me.wantsFirst ?? null, // what this player asked for, before the match
    // Confirmed setup steps — keyed by the SERVER's player1/player2 (see currentPlayerKey)
    player1HeroComplete: !!game.player1State.hero,
    player2HeroComplete: !!game.player2State.hero,
    player1PassiveSkillsComplete: game.player1PassiveSkillsComplete,
    player2PassiveSkillsComplete: game.player2PassiveSkillsComplete,
    player1DeckComplete: game.player1DeckComplete,
    player2DeckComplete: game.player2DeckComplete,
    player1HeroPowersComplete: game.player1HeroPowersComplete,
    player2HeroPowersComplete: game.player2HeroPowersComplete
  }
}

/** How it was decided who plays first; same shape as decideTurn. */
export function turnDecision(game, playerKey) {
  const [me, opponent] = playerKey === 'player1'
    ? [game.player1State, game.player2State]
    : [game.player2State, game.player1State]
  return {
    playsFirst: game.firstTurn.toLowerCase() === playerKey,
    dice: me.diceRoll ? { mine: me.diceRoll, theirs: opponent.diceRoll } : null
  }
}

/** A move of this player as describeMove expects it, before the server tells it back. */
export function ownMove({ type, payload }, playerKey) {
  const { cardId, attackerId, targetId, targetIsHero, damage, power } = payload || {}
  const move = { type, player: playerKey, cardId: cardId ?? attackerId, targetId, targetIsHero, amount: damage }
  switch (type) {
    case 'PLAY_CARD': return move
    case 'APPLY_ATTACK_DAMAGE': return { ...move, type: 'ATTACK' }
    case 'APPLY_HEAL_WITH_TARGET':
      // Played from the hand, it has already been told as a card
      return payload.fromHand ? null
        : { ...move, type: 'HEAL', cardId: payload.healerId, targetId: payload.targetCardId, amount: payload.healAmount }
    case 'APPLY_HERO_POWER_WITH_TARGET': return { ...move, type: 'HERO_POWER', powerId: power.id }
    default: return null
  }
}

/** Game log entry for the move that led from `before` to `after`, or null. */
export function describeMove(move, before, after) {
  if (!move) return null
  const player = move.player === before.currentPlayerKey ? 'player1' : 'player2'
  // A spell is never on the field: it is found in the hand it left, or by its catalog id
  const units = [before.player1, before.player2, after.player1, after.player2].flatMap(p => [...unitsOf(p), ...(p.hand || [])])
  const find = (id) => units.find(c => c.id === id)

  switch (move.type) {
    case 'PLAY_CARD':
      return { type: 'card_played', player, card: find(move.cardId) || ALL_CARDS.find(c => c.id === String(move.cardId).slice(0, 6)), turn: after.turnCount }
    case 'ATTACK':
      return {
        type: 'attack', player, card: find(move.cardId), damage: move.amount,
        target: move.targetIsHero ? { hero: player === 'player1' ? 'player2' : 'player1' } : find(move.targetId)
      }
    case 'HEAL':
      return {
        type: 'heal', player, card: find(move.cardId), damage: move.amount,
        target: move.targetIsHero ? { hero: player } : find(move.targetId)
      }
    case 'HERO_POWER':
      return { type: 'hero_power', player, effect: findPower(move.powerId)?.name, turn: after.turnCount }
    case 'END_TURN':
      return { type: 'turn_start', player: player === 'player1' ? 'player2' : 'player1', turn: after.turnCount }
    default:
      return null
  }
}

/** Animation for a move the opponent has just made, or null if it has none. */
export function moveAnimation(move, state) {
  if (!move || move.player === state.currentPlayerKey || state.gamePhase !== 'PLAYING') return null
  return opponentAnimation({ ...move, unitId: move.cardId, power: findPower(move.powerId) }, state)
}
