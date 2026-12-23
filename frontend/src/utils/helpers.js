import { BIG, SMALL } from './boons.js'
import { heroOf, HERO_PASSIVE_OPTIONS, PASSIVE, STARTING_HP, STARTING_MANA } from './constants.js'
import { rivalIn } from './rivals.js'

export const shuffle = (arr) => {
  const a = arr.slice()
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[a[i], a[j]] = [a[j], a[i]]
  }
  return a
}

// Função NOVA: monta deck na ordem escolhida pelo jogador
export const makeOrderedDeck = (pool, selectedIds) => {
  return selectedIds.map(id => {
    const card = pool.find(c => c.id === id)
    return {...card}
  })
}

export const makeStartingDeck = (pool, size) => {
  const d = []
  let idx = 0
  while (d.length < size) {
    d.push({ ...pool[idx % pool.length] })
    idx++
  }
  return d
}

export const makeStartingHeropower = (pool) => {
  return pool.map(p => ({ ...p }))
}


/** Passives have the same name in both factions, with a suffix in the dark one. */
export const hasPassive = (player, name) => !!player.passiveSkills?.some(id => id.includes(name))

/**
 * What a card in the player's hand really costs, with the passives and talents applied: Eficiência
 * Tática takes 1 from the units of cost 4 or more (not from spells), and the talents take from their
 * own kind of card. A card never costs less than 1. Always from the card's printed cost, so a card that
 * already shows the discount (see Board) is never discounted twice. Mirrors MatchRules.costOf.
 */
export const cardCost = (player, card) => {
  const printed = card.printedMana ?? card.mana
  const t = player.talents || {}
  const off = card.kind === 'spell'
    ? t.spellDiscount || 0
    : (hasPassive(player, 'cheaper_minions') && printed >= PASSIVE.cheaperFrom ? 1 : 0)
      + ((printed >= BIG ? t.bigDiscount : printed <= SMALL ? t.smallDiscount : t.midDiscount) || 0)
  return off ? Math.max(Math.min(1, printed), printed - off) : printed
}

/** How much more damage the player's spells deal: the passive and the talents. */
export const spellPower = (player) =>
  (hasPassive(player, 'spell_power') ? PASSIVE.spellPower : 0) + (player.talents?.spellDamage || 0)

/** What a hero power really costs, with the passives applied. */
export const heroPowerCost = (player, power) =>
  hasPassive(player, 'hero_power_cheap') ? Math.max(0, power.cost - 1) : power.cost

/**
 * Who is on the other side: another player, a rival of the Challenge or of the Story or, in the solo
 * duel, a hero. null if nobody in particular. tr: from useLanguage; the name of a player has no translation.
 */
export const opponentName = ({ isMultiplayer, opponentName, challenge, player2 }, tr) =>
  isMultiplayer ? opponentName : tr(challenge ? rivalIn(challenge).name : heroOf(player2.hero)?.name) ?? null

export function applyHeroPowerEffect(state, playerKey, power) {
  const opponentKey = playerKey === "player1" ? "player2" : "player1"
  const player = state[playerKey]
  const opponent = state[opponentKey]

  switch (power.type) {
    case "damage": {
      return {
        ...state,
        [opponentKey]: {
          ...opponent,
          hp: opponent.hp - power.amount
        },
        [playerKey]: {
          ...player,
          mana: player.mana - power.cost,
          hasUsedHeroPower: true
        }
      }
    }

    case "heal": {
      return {
        ...state,
        [playerKey]: {
          ...player,
          hp: player.hp + power.amount,
          mana: player.mana - power.cost,
          hasUsedHeroPower: true
        }
      }
    }

    case "armor": {
      return {
        ...state,
        [playerKey]: {
          ...player,
          armor: (player.armor ?? 0) + power.amount,
          mana: player.mana - power.cost,
          hasUsedHeroPower: true
        }
      }
    }

    default:
      return state
  }
}

// Aplica efeitos das habilidades passivas
export function applyPassiveEffects(player, passiveSkillIds) {
  const passives = passiveSkillIds.map(id => 
    HERO_PASSIVE_OPTIONS.P1.find(p => p.id === id) || 
    HERO_PASSIVE_OPTIONS.P2.find(p => p.id === id)
  ).filter(Boolean)

  let modifiedPlayer = {...player}

  passives.forEach(passive => {
    const { effect } = passive
    
    switch (effect.stat) {
      case 'startingHP':
        modifiedPlayer.hp = STARTING_HP + effect.value
        break
      
      case 'startingArmor':
        modifiedPlayer.armor = effect.value
        break
      
      case 'maxMana':
        modifiedPlayer.maxMana = STARTING_MANA + effect.value
        modifiedPlayer.mana = modifiedPlayer.maxMana
        break
      
      default:
        break
    }
  })

  return modifiedPlayer
}

/** onError of a card picture: tries the one of its class (only once, since that could fail too). */
export const showClassArt = (type) => ({ currentTarget: img }) => {
  if (img.dataset.failed) return
  img.dataset.failed = 'true'
  img.src = type.backgroundImage
}

let _uidCounter = 0
export const uid = (prefix = '') => `${prefix}${Date.now()}_${++_uidCounter}`