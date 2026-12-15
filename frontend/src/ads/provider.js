/*
 * The ads provider of the build, behind one small interface so a real network can be plugged in
 * later without touching the screens:
 *
 *   banner(placement)  -> { label, href } to draw in the fixed slot, or null
 *   rewarded()         -> Promise<'completed' | 'closed' | 'failed'>, the screen shows it
 *
 * VITE_ADS_PROVIDER:
 *   (empty)       no ads at all: the banner never appears and only supporters can try skins
 *   placeholder   an internal test ad, drawn by the game itself; nothing is loaded from outside
 *
 * A real network (AdSense on the web, AdMob in an app) needs an approved account first: until the
 * owner has one, only "placeholder" exists, and turning ads on in production is a manual step
 * (see docs/OPERACAO.md).
 */

const PLACEHOLDER = {
  name: 'placeholder',
  /** The test banner: the game's own art, a link to nothing outside. */
  banner: () => ({ label: 'placeholder', href: null }),
  /** The test rewarded ad lasts this long, a bit more than the server's minimum. */
  rewardedSeconds: 15,
}

export function createAdsProvider(name) {
  switch ((name || '').trim()) {
    case 'placeholder':
      return PLACEHOLDER
    default:
      return null
  }
}

export const adsProvider = createAdsProvider(import.meta.env?.VITE_ADS_PROVIDER)
