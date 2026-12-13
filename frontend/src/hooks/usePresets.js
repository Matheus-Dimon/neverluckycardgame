import { useCallback, useEffect, useState } from 'react'
import { presetsAPI } from '../utils/api'

export const PRESET_SLOTS = [1, 2, 3]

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
