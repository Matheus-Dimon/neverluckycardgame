import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { cosmetics, useCosmetics } from '../utils/cosmetics.js'
import { HEROES } from '../utils/constants.js'

/*
 * What the three heroes of the menu wear, and changing it there. The clothes change at once; the server is
 * told once the player has stopped choosing, one thing at a time, and it has the last word: what it refuses
 * comes off again.
 */
export const WORN = { skin: 'HERO_SKIN', weapon: 'HERO_WEAPON' }
const STOPPED_MS = 500

/** What each hero wears, by portrait: { guerreiro: { skin, weapon }, ... }. */
export const looksOf = (equipped = {}) => Object.fromEntries(HEROES.map(({ id, portrait }) => [portrait, {
  skin: equipped[`HERO_SKIN:${id}`] || null, weapon: equipped[`HERO_WEAPON:${id}`] || null,
}]))

/** What that hero may wear in that place, their own first (null): what the player owns, has for the day, or is everyone's. */
export function wearable({ catalog, owned, trials = [] }, type, heroId) {
  const mine = new Set([...owned, ...trials].map(one => one.itemId))
  return [null, ...catalog.filter(item => item.type === type && item.hero === heroId && (mine.has(item.id) || item.origin === 'FREE'))]
}

export function useWardrobe() {
  const worn = useCosmetics()
  const [wish, setWish] = useState({}) // place: item, until the server has it
  const [refused, setRefused] = useState(false)
  const waiting = useRef({}) // place: { id, timer }
  const line = useRef(Promise.resolve())

  const tell = useCallback((place) => {
    const { id, timer } = waiting.current[place]
    clearTimeout(timer)
    delete waiting.current[place]
    line.current = line.current
      .then(() => (id ? cosmetics.equip(id) : cosmetics.unequip(place)))
      .catch(() => setRefused(true))
      .then(() => setWish(all => { const { [place]: now, ...rest } = all; return now === id ? rest : all }))
  }, [])
  useEffect(() => () => Object.keys(waiting.current).forEach(tell), [tell]) // leaving the menu: it is told now

  const put = useCallback((place, id) => {
    clearTimeout(waiting.current[place]?.timer)
    waiting.current[place] = { id, timer: setTimeout(() => tell(place), STOPPED_MS) }
    setRefused(false)
    setWish(all => ({ ...all, [place]: id }))
  }, [tell])

  const looks = useMemo(() => looksOf({ ...worn.equipped, ...wish }), [worn.equipped, wish])
  return { worn, looks, put, refused }
}
