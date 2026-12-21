import { Capacitor } from '@capacitor/core'

/*
 * What differs between the site and the Android app (Capacitor). The game itself is the same
 * build: only links, the back button, the connection notice and the return from Pix change here.
 * The native plugins load on demand, so the site never downloads them.
 */

/** True inside the Android app, false in any browser. */
export const isNativeApp = () => Capacitor.isNativePlatform()

/** True inside the Windows program (desktop/main.js), which shows the site in a window of its own. */
export const isDesktopApp = () => typeof navigator !== 'undefined' && / NeverLuckyDesktop\//.test(navigator.userAgent)

/** True in either program, where no ad network is allowed to draw. */
export const isInstalled = () => isNativeApp() || isDesktopApp()

/** The public site, where terms, privacy and pages opened by link live (the app's own origin is local). */
export const PUBLIC_SITE_URL = (import.meta.env?.VITE_PUBLIC_SITE_URL || 'https://neverluckycardgame.vercel.app').replace(/\/+$/, '')

/** Opens an address outside the game: a new tab on the site, the system browser in the app. */
export async function openExternal(url) {
  if (!url) return
  if (!isNativeApp()) {
    window.open(url, '_blank', 'noopener,noreferrer')
    return
  }
  const { Browser } = await import('@capacitor/browser')
  await Browser.open({ url })
}

/** The full public address of a page of the site ('/terms'), for opening it outside the app. */
export const siteUrl = (path) => `${PUBLIC_SITE_URL}${path.startsWith('/') ? path : `/${path}`}`

/** Opens the terms or the privacy policy: a new tab on the site, the browser in the app. */
export const openLegal = (kind) => (isNativeApp() ? openExternal(siteUrl(`/${kind}`)) : window.open(`/${kind}`, '_blank', 'noopener'))

/**
 * Calls back when the player returns to the game (the app comes back to the front, or the tab
 * becomes visible again), as after paying a Pix in the bank's app. Returns the unsubscribe.
 */
export function onResume(callback) {
  const onVisible = () => { if (document.visibilityState === 'visible') callback() }
  document.addEventListener('visibilitychange', onVisible)
  let removeNative = null
  let gone = false
  if (isNativeApp()) {
    import('@capacitor/app').then(({ App }) => App.addListener('resume', callback)).then((handle) => {
      if (gone) handle.remove()
      else removeNative = () => handle.remove()
    })
  }
  return () => {
    gone = true
    document.removeEventListener('visibilitychange', onVisible)
    if (removeNative) removeNative()
  }
}

/*
 * Selling inside the Android app. Google Play requires its own billing for digital items sold in
 * an app, so the app does not sell by default: it shows the shop, the collection and equips what
 * the account owns (bought on the site, the same inventory). VITE_APP_PURCHASES, set at build:
 *   (empty)  no buying in the app (default)
 *   pix      Pix inside the app: only if the owner decides Play's rules allow it for these items
 * Google Play Billing is not built yet (docs/ANDROID.md describes how it plugs into the orders).
 */
export const APP_PURCHASES = import.meta.env?.VITE_APP_PURCHASES || ''

/** Whether buying is offered here: always on the site, in the app only when the build allows it. */
export const canSellHere = () => !isNativeApp() || APP_PURCHASES === 'pix'

/** Closes the app (Android only). */
export async function exitApp() {
  if (!isNativeApp()) return
  const { App } = await import('@capacitor/app')
  App.exitApp()
}
