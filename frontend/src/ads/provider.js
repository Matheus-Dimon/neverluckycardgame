/*
 * The ads provider of the build, behind one small interface so the screens do not know which it is.
 *
 * VITE_ADS_PROVIDER:
 *   (empty)       no ads at all: the banner never appears and only supporters can try skins
 *   placeholder   an internal test ad, drawn by the game itself; nothing is loaded from outside
 *   adsense       Google AdSense, with VITE_ADSENSE_CLIENT and VITE_ADSENSE_SLOT (both public ids).
 *                 Only the banner: AdSense has no rewarded ad here, so it does not turn the skin
 *                 trial on. VITE_ADSENSE_PLACEMENTS can narrow it ("shop,collection").
 *
 * Turning real ads on is the owner's step, after Google approves the site (docs/lancamento/adsense.md).
 */
import { adsenseClient, adsenseSlot } from './adsenseIds.js'

const PLACEHOLDER = {
  name: 'placeholder',
  /** The test rewarded ad lasts this long, a bit more than the server's minimum. */
  rewardedSeconds: 15,
}

function adsense(env) {
  const client = adsenseClient(env.VITE_ADSENSE_CLIENT)
  const slot = adsenseSlot(env.VITE_ADSENSE_SLOT)
  if (!client || !slot) return null
  const placements = (env.VITE_ADSENSE_PLACEMENTS || '').split(',').map(p => p.trim()).filter(Boolean)
  return {
    name: 'adsense', client, slot, needsConsent: true,
    placements: placements.length ? placements : null,
    test: !!env.DEV, // on a developer's machine: test ads, which count nothing
  }
}

export function createAdsProvider(env = {}) {
  switch ((env.VITE_ADS_PROVIDER || '').trim()) {
    case 'placeholder':
      return PLACEHOLDER
    case 'adsense':
      return adsense(env)
    default:
      return null
  }
}

export const adsProvider = createAdsProvider(import.meta.env)
