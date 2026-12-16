import { useEffect, useState } from 'react'
import { cosmeticsAPI } from '../utils/api.js'
import { cosmetics, itemOf, lookOf, useCosmetics } from '../utils/cosmetics.js'

/**
 * What each side of a match wears. Mine comes from my inventory; the opponent's, online, is asked
 * once when the match opens. Neither goes through the moves: a look that is late only shows late.
 * Against the computer, the Story and the Challenge the rival wears nothing.
 */
export default function useMatchLooks(state, language) {
  const { catalog, equipped } = useCosmetics()
  const [theirEquipped, setTheirEquipped] = useState({})
  const opponent = state.isMultiplayer ? state.opponentName : null

  useEffect(() => {
    cosmetics.loadCatalog().catch(() => {})
    cosmetics.loadMine().catch(() => {})
  }, [])

  useEffect(() => {
    setTheirEquipped({})
    if (!opponent) return
    let live = true
    cosmeticsAPI.equipped([opponent])
      .then(byName => { if (live) setTheirEquipped(byName[opponent] || {}) })
      .catch(() => {})
    return () => { live = false }
  }, [opponent, state.gameId])

  const nameOf = (id) => {
    const item = id && itemOf(catalog, id)
    return item ? item.name[language] || item.name.pt : undefined
  }
  const mine = lookOf(equipped, state.player1?.hero)
  const theirs = lookOf(theirEquipped, state.player2?.hero)
  const rarityOf = (id) => (id && itemOf(catalog, id)?.rarity) || null
  return {
    mine,
    theirs,
    myRarity: rarityOf(mine.skin), // the frame of each portrait follows the skin's rarity
    theirRarity: rarityOf(theirs.skin),
    myTitle: nameOf(mine.title),
    myBadge: nameOf(mine.badge),
    theirTitle: nameOf(theirs.title),
    theirBadge: nameOf(theirs.badge),
  }
}
