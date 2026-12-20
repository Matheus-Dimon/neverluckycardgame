// Run with: npm test (node --test, no extra dependency)
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { BANNER_PLACEMENTS, bannerAllowed, experimentVariant, trialOffer } from '../src/ads/adRules.js'
import { createAdsProvider } from '../src/ads/provider.js'
import { adsTxt, adsenseClient } from '../src/ads/adsenseIds.js'
import { createConsent } from '../src/ads/consent.js'
import { createAnalytics, minutesBucket } from '../src/utils/analyticsCore.js'

const provider = createAdsProvider({ VITE_ADS_PROVIDER: 'placeholder' })
const inGroup = { showBanner: true, bannerGroup: 'banner', bannerExperiment: true, adsHidden: false, supporter: false, passPremium: false }
const where = { provider, desktop: true, native: false }

test('flag off: no banner anywhere, for anyone', () => {
  const off = { showBanner: false, bannerGroup: null, bannerExperiment: false, adsHidden: false }
  for (const placement of [...BANNER_PLACEMENTS, 'match']) {
    assert.equal(bannerAllowed({ me: off, placement, ...where }), false)
  }
  assert.equal(bannerAllowed({ me: null, placement: 'menu', ...where }), false)
  assert.equal(experimentVariant({ me: off, ...where }), null)
})

test('flag on: only menu, lobby, profile, shop and collection; never a match, ranked, tutorial or result', () => {
  for (const placement of ['menu', 'lobby', 'profile', 'shop', 'collection']) assert.equal(bannerAllowed({ me: inGroup, placement, ...where }), true)
  for (const placement of ['match', 'board', 'ranked', 'tutorial', 'result', 'setup', 'story', undefined]) {
    assert.equal(bannerAllowed({ me: inGroup, placement, ...where }), false, String(placement))
  }
})

test('the banner is desktop web only and needs a provider in the build', () => {
  assert.equal(bannerAllowed({ me: inGroup, placement: 'menu', provider, desktop: false, native: false }), false)
  assert.equal(bannerAllowed({ me: inGroup, placement: 'menu', provider, desktop: true, native: true }), false)
  assert.equal(bannerAllowed({ me: inGroup, placement: 'menu', provider: null, desktop: true, native: false }), false)
})

test('supporters and pass holders never see it and are outside the experiment', () => {
  const supporter = { ...inGroup, supporter: true, adsHidden: true, showBanner: false, bannerGroup: null }
  const pass = { ...inGroup, passPremium: true, adsHidden: true, showBanner: false, bannerGroup: null }
  // Even if a stale answer still said showBanner, being a supporter wins
  assert.equal(bannerAllowed({ me: { ...supporter, showBanner: true }, placement: 'menu', ...where }), false)
  assert.equal(bannerAllowed({ me: pass, placement: 'menu', ...where }), false)
  assert.equal(experimentVariant({ me: supporter, ...where }), 'hidden')
  assert.equal(experimentVariant({ me: { ...inGroup, bannerGroup: 'none', showBanner: false }, ...where }), 'none')
  assert.equal(experimentVariant({ me: inGroup, ...where }), 'banner')
  assert.equal(experimentVariant({ me: inGroup, provider, desktop: false, native: false }), null)
})

test('the skin trial: supporters need no ad; others need an ads provider; never for what is owned', () => {
  const rewarded = { enabled: true, cap: 3, left: 2, needsAd: true, triable: ['skin_mago_sombra'] }
  assert.deepEqual(trialOffer({ me: { rewarded }, itemId: 'skin_mago_sombra', owned: false, provider }), { needsAd: true, left: 2, cap: 3 })
  assert.equal(trialOffer({ me: { rewarded }, itemId: 'skin_mago_sombra', owned: false, provider: null }), null)
  assert.deepEqual(trialOffer({ me: { rewarded: { ...rewarded, needsAd: false } }, itemId: 'skin_mago_sombra', owned: false, provider: null }),
    { needsAd: false, left: 2, cap: 3 })
  assert.equal(trialOffer({ me: { rewarded }, itemId: 'skin_mago_sombra', owned: true, provider }), null)
  assert.equal(trialOffer({ me: { rewarded }, itemId: 'frame_fundador', owned: false, provider }), null)
  assert.equal(trialOffer({ me: { rewarded: { ...rewarded, enabled: false } }, itemId: 'skin_mago_sombra', owned: false, provider }), null)
})

const ids = { VITE_ADS_PROVIDER: 'adsense', VITE_ADSENSE_CLIENT: 'ca-pub-1234567890123456', VITE_ADSENSE_SLOT: '1234567890' }

test('AdSense exists only with real-looking ids, can be narrowed, and never lends a skin', () => {
  const adsense = createAdsProvider(ids)
  assert.equal(adsense.client, 'ca-pub-1234567890123456')
  assert.equal(adsense.needsConsent, true)
  assert.equal(createAdsProvider({ ...ids, VITE_ADSENSE_CLIENT: 'ca-pub-XXXX' }), null)
  assert.equal(createAdsProvider({ ...ids, VITE_ADSENSE_SLOT: '' }), null)
  assert.equal(createAdsProvider({ ...ids, VITE_ADS_PROVIDER: '' }), null, 'the ids alone turn nothing on')
  assert.equal(createAdsProvider({}), null)

  for (const placement of ['match', 'ranked', 'tutorial', 'result']) {
    assert.equal(bannerAllowed({ me: inGroup, placement, ...where, provider: adsense }), false)
  }
  const narrow = createAdsProvider({ ...ids, VITE_ADSENSE_PLACEMENTS: 'shop, collection, match' })
  assert.deepEqual(['menu', 'shop', 'collection', 'match'].map(placement => bannerAllowed({ me: inGroup, placement, ...where, provider: narrow })),
    [false, true, true, false], 'a placement that does not exist cannot be added')

  const rewarded = { enabled: true, cap: 3, left: 2, needsAd: true, triable: ['skin_mago_sombra'] }
  assert.equal(trialOffer({ me: { rewarded }, itemId: 'skin_mago_sombra', owned: false, provider: adsense }), null)
})

test('ads.txt: the line of the real publisher, or no file', () => {
  assert.equal(adsTxt('ca-pub-1234567890123456'), 'google.com, pub-1234567890123456, DIRECT, f08c47fec0942fa0\n')
  assert.equal(adsTxt('pub-1234567890123456'), adsTxt(' ca-pub-1234567890123456 '))
  for (const bad of [undefined, '', 'pub-XXXX', 'ca-pub-123', 'google.com, pub-1234567890123456']) {
    assert.equal(adsenseClient(bad), null)
    assert.equal(adsTxt(bad), null)
  }
})

test('the answer about ads: none at first, kept, and it can be taken back', () => {
  const data = new Map()
  const storage = { getItem: k => data.get(k) ?? null, setItem: (k, v) => data.set(k, v), removeItem: k => data.delete(k) }
  const consent = createConsent(storage)
  assert.equal(consent.get(), null)
  consent.set('common')
  assert.equal(createConsent(storage).get(), 'common')
  consent.set('personalized')
  assert.equal(consent.get(), 'personalized')
  consent.set(null)
  assert.equal(createConsent(storage).get(), null)
  data.set('nl.ads.consent', 'yes to all')
  assert.equal(createConsent(storage).get(), null, 'an unknown answer is no answer')
  const blocked = createConsent({ getItem() { throw new Error() }, setItem() { throw new Error() }, removeItem() { throw new Error() } })
  blocked.set('common')
  assert.equal(blocked.get(), 'common')
})

test('experiment events: the group once a day, sessions bucketed, nothing when off', () => {
  const sent = []
  const data = new Map()
  const storage = { getItem: k => data.get(k) ?? null, setItem: (k, v) => data.set(k, String(v)) }
  let now = new Date('2027-01-10T12:00:00Z')
  const analytics = createAnalytics({ provider: { send: e => { sent.push(e) } }, storage, now: () => now, newId: () => 'id-12345678' })

  analytics.experiment('banner')
  analytics.experiment('banner')
  analytics.experiment(null)
  assert.deepEqual(sent.map(e => [e.name, e.props]), [['ad_experiment', { variant: 'banner' }]])
  now = new Date('2027-01-11T12:00:00Z')
  analytics.experiment('banner')
  assert.equal(sent.length, 2)

  analytics.sessionEnded(5_000, 'none') // too short to be a session
  analytics.sessionEnded(20 * 60_000, 'none')
  analytics.sessionEnded(20 * 60_000, null) // not in the experiment
  assert.deepEqual(sent.at(-1).props, { minutes: '15-30', variant: 'none' })
  assert.equal(sent.length, 3)

  assert.equal(minutesBucket(60_000), '0-5')
  assert.equal(minutesBucket(10 * 60_000), '5-15')
  assert.equal(minutesBucket(45 * 60_000), '30-60')
  assert.equal(minutesBucket(3 * 3600_000), '60+')

  const off = createAnalytics({ provider: null, storage, newId: () => 'x' })
  off.experiment('banner')
  off.sessionEnded(20 * 60_000, 'banner')
  assert.equal(sent.length, 3)
})
