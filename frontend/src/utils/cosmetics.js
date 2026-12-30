import { useSyncExternalStore } from 'react'
import { cosmeticsAPI } from './api.js'

export { TYPE_ORDER, itemOf, lookOf, formatPrice, skinPortrait, paletteOf, paletteOfSet } from './cosmeticLook.js'

/*
 * The cosmetics on this screen: the catalog (from the server, with the prices) and what the player
 * owns and wears. The server decides all of it; this only keeps the last answer so every screen
 * reads the same. Nothing here is read by the rules of a match.
 */

const EMPTY = { catalog: [], purchasesEnabled: false, catalogLoaded: false, owned: [], equipped: {}, trials: [], mineLoaded: false }
let state = EMPTY
const listeners = new Set()
const set = (patch) => {
  state = { ...state, ...patch }
  listeners.forEach(listener => listener())
}

let catalogRequest = null

export const cosmetics = {
  get: () => state,
  subscribe: (listener) => {
    listeners.add(listener)
    return () => listeners.delete(listener)
  },

  /** Asked once per visit: the catalog changes only with a new version of the server. */
  loadCatalog() {
    if (!catalogRequest) {
      catalogRequest = cosmeticsAPI.catalog()
        .then(({ items, purchasesEnabled }) => set({ catalog: items, purchasesEnabled: !!purchasesEnabled, catalogLoaded: true }))
        .catch(error => {
          catalogRequest = null
          throw error
        })
    }
    return catalogRequest
  },

  /** What the logged-in player owns and wears, fresh from the server. */
  async loadMine() {
    if (!localStorage.getItem('authToken')) return
    // trials: skins lent for a day (after an optional ad); worn like owned ones until they expire
    const { owned, equipped, trials } = await cosmeticsAPI.mine()
    set({ owned, equipped: equipped || {}, trials: trials || [], mineLoaded: true })
  },

  async equip(itemId) {
    set({ equipped: await cosmeticsAPI.equip(itemId) })
  },

  async unequip(slot) {
    set({ equipped: await cosmeticsAPI.unequip(slot) })
  },

  /** On logout: the next account starts with nothing on. */
  forget() {
    set({ owned: [], equipped: {}, trials: [], mineLoaded: false })
  },
}

export const useCosmetics = () => useSyncExternalStore(cosmetics.subscribe, cosmetics.get, cosmetics.get)
