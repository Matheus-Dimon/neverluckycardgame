import { useSyncExternalStore } from 'react'
import { cosmeticsAPI } from './api.js'

export { TYPE_ORDER, itemOf, lookOf, formatPrice, skinPortrait, paletteOf, paletteOfSet } from './cosmeticLook.js'

/*
 * The cosmetics on this screen: the catalog (from the server, with the prices) and what the player
 * owns and wears. The server decides all of it; this only keeps the last answer so every screen
 * reads the same. Nothing here is read by the rules of a match.
 */

const EMPTY = { catalog: [], purchasesEnabled: false, catalogLoaded: false, owned: [], equipped: {}, trials: [], mineLoaded: false, known: false } // known: equipped is from the last visit
let state = EMPTY
const listeners = new Set()
const set = (patch) => {
  state = { ...state, ...patch }
  listeners.forEach(listener => listener())
}

let catalogRequest = null

/* What the account last wore on this device, so that the menu dresses the heroes before the server answers */
const WORN = 'neverlucky.worn'
let owner = null // whose it is
let early = null // what is worn, asked for while the game is still being downloaded
const remembered = (name) => {
  try {
    const kept = JSON.parse(localStorage.getItem(WORN))
    return kept?.of === name ? kept.equipped : null
  } catch { return null }
}
const remember = (equipped) => {
  try {
    if (equipped) localStorage.setItem(WORN, JSON.stringify({ of: owner, equipped }))
    else localStorage.removeItem(WORN)
  } catch { /* no storage: the heroes dress when the server answers */ }
}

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
    const asked = owner
    const { owned, equipped, trials } = await cosmeticsAPI.mine()
    if (asked !== owner) return // that account has left meanwhile
    set({ owned, equipped: equipped || {}, trials: trials || [], mineLoaded: true })
    if (owner) remember(state.equipped)
  },

  /** Somebody came in: what they last wore here goes on at once, and what they wear now is asked for. */
  greet(name) {
    owner = name
    const equipped = remembered(name)
    if (equipped && !state.mineLoaded) set({ equipped, known: true })
    early = cosmetics.loadMine().catch(() => {}).finally(() => { early = null })
  },

  /** What is worn now: the answer already on its way, or a fresh one. */
  dressed: () => early || cosmetics.loadMine(),

  /** On logout: the next account starts with nothing on. */
  forget() {
    owner = early = null
    remember(null)
    set({ owned: [], equipped: {}, trials: [], mineLoaded: false, known: false })
  },
}

export const useCosmetics = () => useSyncExternalStore(cosmetics.subscribe, cosmetics.get, cosmetics.get)
