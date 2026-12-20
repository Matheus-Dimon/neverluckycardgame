import { useCallback, useEffect, useState } from 'react'
import { presetsAPI } from '../utils/api'
import { CHOSEN_POWERS, DECK_MAX, DECK_MIN } from '../utils/constants.js'

export const PRESET_SLOTS = [1, 2, 3]

/** Whether the setup can go straight into a match, as PresetService.hasReady (older ones have 2 powers). */
export const isReady = (preset) => preset?.heroPowers?.length === CHOSEN_POWERS
  && preset.deckCards.length >= DECK_MIN && preset.deckCards.length <= DECK_MAX

/** The account's saved setups. `presets` is null until they have loaded. */
export default function usePresets() {
  const [presets, setPresets] = useState(null)
  const [failed, setFailed] = useState(false)

  const load = useCallback(async () => {
    setFailed(false)
    try {
      setPresets(await presetsAPI.list())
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

  return { presets, failed, load, save, remove }
}
