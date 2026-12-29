/*
 * Where and to whom an ad may appear. No React, no import.meta: node --test reads it.
 *
 * The banner: only on the menu, the friends lobby, the profile, the shop and the collection, only on a desktop browser
 * (wide screen and a mouse), only for an account the server put in the banner group, and never
 * for a supporter or an active pass holder. There is no placement for a match, ranked, the
 * tutorial or a result screen, so asking for one there always says no.
 */

export const BANNER_PLACEMENTS = ['menu', 'lobby', 'profile', 'shop', 'collection']

/** The size of the only banner there is: a tall one beside the content, so nothing moves. */
export const BANNER_SIZE = { width: 160, height: 600 }

/** On the menu it lies down, as one of the slides of the news. */
export const MENU_BANNER_SIZE = { width: 468, height: 60 }

/** A screen wide and tall enough for the banner beside the menu, with a mouse. */
export const DESKTOP_QUERY = '(min-width: 1280px) and (min-height: 760px) and (pointer: fine)'

/**
 * me: the server's /api/monetization/me (null while unknown). provider: the ads provider of the
 * build (null when none). desktop, native: where the game runs.
 */
export function bannerAllowed({ me, placement, provider, desktop, native }) {
  if (!me || !provider || native || !desktop) return false
  if (!BANNER_PLACEMENTS.includes(placement)) return false
  if (provider.placements && !provider.placements.includes(placement)) return false
  if (me.adsHidden || me.supporter || me.passPremium) return false
  return me.showBanner === true
}

/**
 * The group this browser is counted in for the experiment, or null when it does not take part:
 * the experiment off, the build without ads, or not a desktop browser (where both groups would
 * look the same). Supporters and pass holders are "hidden", outside both groups.
 */
export function experimentVariant({ me, provider, desktop, native }) {
  if (!me || !me.bannerExperiment || !provider || native || !desktop) return null
  if (me.adsHidden) return 'hidden'
  return me.bannerGroup === 'banner' ? 'banner' : 'none'
}

/**
 * The skin tried for a day, in the shop. A supporter gets it without an ad; anyone else needs a
 * build whose ads provider has rewarded ads (AdSense has none). Never offered during a match (the shop is not one).
 */
export function trialOffer({ me, itemId, owned, provider }) {
  const rewarded = me?.rewarded
  if (!rewarded?.enabled || owned) return null
  if (!rewarded.triable?.includes(itemId)) return null
  if (rewarded.needsAd && !provider?.rewardedSeconds) return null
  return { needsAd: !!rewarded.needsAd, left: rewarded.left, cap: rewarded.cap }
}
