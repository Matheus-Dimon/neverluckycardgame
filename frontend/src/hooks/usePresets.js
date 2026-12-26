import { useCallback, useEffect, useState } from 'react'
import { presetsAPI } from '../utils/api'
import { CHOSEN_POWERS, DECK_MAX, DECK_MIN } from '../utils/constants.js'

/** The places of every account; the shop sells 3 and 6 more (PresetService.EXTRA_SLOTS in the server). */
export const PRESET_SLOTS = [1, 2, 3]
/** The places to show: as many as the account has, and any past them that still keeps a deck (after a refund). */
export const slotsOf = (count, presets) =>
  [...new Set([...Array.from({ length: count }, (_, i) => i + 1), ...(presets || []).map(p => p.slot)])].sort((a, b) => a - b)

/** Whether the setup can go straight into a match, as PresetService.hasReady (older ones have 2 powers). */
export const isReady = (preset) => preset?.heroPowers?.length === CHOSEN_POWERS
  && preset.deckCards.length >= DECK_MIN && preset.deckCards.length <= DECK_MAX

/** The account's saved setups. `presets` is null until they have loaded. */
export default function usePresets() {
  const [presets, setPresets] = useState(null)
  const [failed, setFailed] = useState(false)
  const [count, setCount] = useState(PRESET_SLOTS.length)

  const load = useCallback(async () => {
    setFailed(false)
    try {
      setPresets(await presetsAPI.list())
      presetsAPI.slots().then(({ slots }) => setCount(slots)).catch(() => {}) // an older server: the 3 of everyone
    } catch (error) {
      console.error('Failed to load presets:', error)
      setFailed(true)
    }
  }, [])

  useEffect(() => { load() }, [load])

  const save = async (slot, preset) => {
    const saved = await presetsAPI.save(slot, preset)
    setPresets(prev => [...(prev || []).filter(p => p.slot !== slot), saved])
  }

  const remove = async (slot) => {
    await presetsAPI.remove(slot)
    setPresets(prev => (prev || []).filter(p => p.slot !== slot))
  }

  return { presets, failed, load, save, remove, slots: slotsOf(count, presets), count }
}
