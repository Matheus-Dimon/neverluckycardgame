import { useSyncExternalStore } from 'react'
import { monetizationAPI, seasonAPI } from './api.js'
import { analytics } from './analytics.js'
import { adsProvider } from '../ads/provider.js'
import { DESKTOP_QUERY, experimentVariant } from '../ads/adRules.js'
import { isNativeApp } from '../native/platform.js'

/*
 * What the server says about this account and ads, the pass and the supporter (GET
 * /api/monetization/me), kept so every menu reads the same answer. All of it is off by default
 * on the server; while it is unknown or off, the menus are exactly what they were before.
 */

let state = { me: null }
const listeners = new Set()
const set = (patch) => {
  state = { ...state, ...patch }
  listeners.forEach(listener => listener())
}

const desktop = () => typeof window !== 'undefined' && !!window.matchMedia?.(DESKTOP_QUERY).matches

export const monetization = {
  get: () => state,
  subscribe: (listener) => {
    listeners.add(listener)
    return () => listeners.delete(listener)
  },

  /** Asked when a menu opens. Failing changes nothing: no answer means no ads and no pass. */
  async load() {
    if (!localStorage.getItem('authToken')) return
    try {
      const me = await monetizationAPI.me()
      set({ me })
      const variant = experimentVariant({ me, provider: adsProvider, desktop: desktop(), native: isNativeApp() })
      analytics.experiment(variant)
    } catch {
      /* the menus stay as they are */
    }
  },

  /** A match played on this device ended: xp for the season pass (the server limits it). */
  reportLocalMatch(mode, won) {
    if (!state.me?.seasonRunning || !localStorage.getItem('authToken')) return
    seasonAPI.localMatch(mode, won).catch(() => {})
  },

  forget() {
    set({ me: null })
  },

  /** The experiment's variant for this browser now, or null if it takes no part. */
  variant() {
    return experimentVariant({ me: state.me, provider: adsProvider, desktop: desktop(), native: isNativeApp() })
  },
}

export const useMonetization = () => useSyncExternalStore(monetization.subscribe, monetization.get)

/**
 * How long people play, for the banner experiment only: from when the game is visible until it is
 * hidden or closed. Sent only for a browser that takes part (see experimentVariant).
 */
export function installSessionTracking() {
  if (typeof document === 'undefined') return
  let startedAt = document.visibilityState === 'visible' ? Date.now() : null
  const end = () => {
    if (startedAt == null) return
    analytics.sessionEnded(Date.now() - startedAt, monetization.variant())
    startedAt = null
  }
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'hidden') end()
    else if (startedAt == null) startedAt = Date.now()
  })
  window.addEventListener('pagehide', end)
}
