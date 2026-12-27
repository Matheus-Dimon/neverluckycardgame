/*
 * Product analytics, without anything about the person: no name, e-mail, IP or account id. Each
 * browser gets a random id, made only when analytics is on, so that "came back another day" can be
 * counted. analytics.js wires this to the build's configuration; this file has no import.meta, so
 * the tests (frontend/tests) run it in Node.
 *
 * A provider is { send(event) }: it may fail or be slow, and the game never waits for it.
 */

/** Every event there is, and the only properties each one may carry. */
export const EVENTS = {
  signup: [],
  login: [],
  tutorial_started: [],
  tutorial_completed: [],
  first_match: ['mode'],
  second_match: ['mode'],
  match_completed: ['mode', 'result'],
  ranked_queue_joined: [],
  ranked_queue_left: [],
  returned_another_day: ['daysAway'],
  // Where someone came from: the links of docs/lancamento carry utm_source and utm_content
  campaign_arrival: ['source', 'post'],
  // Monetization experiments (prompt 05): what was shown and clicked, never who
  ad_banner_shown: ['placement', 'variant'],
  ad_banner_clicked: ['placement', 'variant'],
  rewarded_ad_completed: ['placement'],
  // The banner experiment: the group of this browser (once a day) and how long a session lasted.
  // hidden = a supporter or pass holder, outside the experiment
  ad_experiment: ['variant'],
  session_length: ['minutes', 'variant'],
  // The portal (screens/portal): arriving, pressing Play, downloading, voting and opening a network
  portal_arrival: ['section'],
  portal_play: ['where'],
  portal_download: ['platform'],
  portal_vote: [],
  portal_social: ['network'],
}

/** The networks and the posts a link can name: 'bio' or the number of a post, p01 to p99. */
export const SOURCES = ['discord', 'instagram', 'facebook', 'youtube', 'x', 'tiktok']
export const POSTS = ['bio', ...Array.from({ length: 99 }, (_, i) => `p${String(i + 1).padStart(2, '0')}`)]

/** The parts of the portal an address opens on (App.jsx); top: / or /portal. */
export const PORTAL_SECTIONS = ['top', 'home', 'portal', 'news', 'roadmap', 'download']

export const MODES = ['solo', 'story', 'challenge', 'friends', 'ranked', 'tutorial']
const ALLOWED_VALUES = {
  mode: MODES,
  result: ['win', 'loss'],
  placement: ['menu', 'lobby', 'profile', 'shop', 'collection'],
  source: SOURCES,
  post: POSTS,
  variant: ['banner', 'none', 'hidden'],
  minutes: ['0-5', '5-15', '15-30', '30-60', '60+'],
  section: PORTAL_SECTIONS,
  where: ['bar', 'hero', 'downloads', 'final'],
  platform: ['windows', 'apk', 'play', 'steam'],
  network: ['discord', 'instagram', 'facebook', 'youtube', 'x', 'tiktok', 'steam', 'support'],
}

const KEYS = {
  id: 'nl.analytics.id', lastDay: 'nl.analytics.lastDay', matches: 'nl.analytics.matches',
  experimentDay: 'nl.analytics.experimentDay',
}

/** How long a session lasted, in the buckets the events accept. */
export const minutesBucket = (ms) => {
  const minutes = ms / 60_000
  return minutes < 5 ? '0-5' : minutes < 15 ? '5-15' : minutes < 30 ? '15-30' : minutes < 60 ? '30-60' : '60+'
}

const dayOf = (date) => date.toISOString().slice(0, 10)
const daysBetween = (from, to) => Math.round((Date.parse(to) - Date.parse(from)) / 86_400_000)
const bucket = (days) => days <= 1 ? '1' : days <= 7 ? '2-7' : days <= 30 ? '8-30' : '30+'

function clean(name, props) {
  const out = {}
  for (const key of EVENTS[name]) {
    const value = props?.[key]
    if (value === undefined) continue
    if (ALLOWED_VALUES[key] && !ALLOWED_VALUES[key].includes(value)) continue
    out[key] = value
  }
  return out
}

/**
 * provider: null turns everything off: no id is created, nothing is stored and nothing is sent.
 * storage: like localStorage. now: the clock. newId: makes the random id of the browser.
 */
export function createAnalytics({ provider, storage, now = () => new Date(), newId }) {
  const enabled = !!provider

  const read = (key) => { try { return storage?.getItem(key) } catch { return null } }
  const write = (key, value) => { try { storage?.setItem(key, value) } catch { /* private mode */ } }

  function browserId() {
    let id = read(KEYS.id)
    if (!id) { id = newId(); write(KEYS.id, id) }
    return id
  }

  function track(name, props) {
    if (!enabled || !EVENTS[name]) return false
    const event = { name, props: clean(name, props), anonId: browserId(), day: dayOf(now()) }
    try {
      Promise.resolve(provider.send(event)).catch(() => {})
    } catch { /* a broken provider never breaks the screen */ }
    return true
  }

  /** Once when the game opens: says whether this browser had come on an earlier day. */
  function visit() {
    if (!enabled) return
    const today = dayOf(now())
    const last = read(KEYS.lastDay)
    write(KEYS.lastDay, today)
    if (last && last < today) track('returned_another_day', { daysAway: bucket(daysBetween(last, today)) })
  }

  /** Opened by one of the game's own links: which network and which post. Anything else is ignored. */
  function arrival(search) {
    const params = new URLSearchParams(search)
    const source = params.get('utm_source')
    if (!enabled || !SOURCES.includes(source)) return
    track('campaign_arrival', { source, post: params.get('utm_content') ?? undefined })
  }

  /** A match that reached its end. The first two of this browser also count apart. */
  function matchCompleted(mode, won) {
    if (!enabled) return
    const count = Number(read(KEYS.matches) || 0) + 1
    write(KEYS.matches, String(count))
    track('match_completed', { mode, result: won ? 'win' : 'loss' })
    if (count === 1) track('first_match', { mode })
    if (count === 2) track('second_match', { mode })
  }

  /** The banner group of this browser, at most once a day, so retention can be split by group. */
  function experiment(variant) {
    if (!enabled || !variant) return
    const today = dayOf(now())
    const key = `${today}:${variant}`
    if (read(KEYS.experimentDay) === key) return
    write(KEYS.experimentDay, key)
    track('ad_experiment', { variant })
  }

  /** A session ended (the tab was hidden or closed) after this long. Very short ones are not sessions. */
  function sessionEnded(ms, variant) {
    if (!enabled || !variant || ms < 10_000) return
    track('session_length', { minutes: minutesBucket(ms), variant })
  }

  return { enabled, track, visit, arrival, matchCompleted, experiment, sessionEnded }
}

/** Sends to our own server, which keeps the events only if it was set up to (ANALYTICS_ENABLED). */
export const internalProvider = (baseUrl, fetchImpl) => ({
  send: (event) => fetchImpl(`${baseUrl}/api/analytics/events`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(event),
    keepalive: true,
  }),
})

/** PostHog's capture API: no script is loaded and no cookie is set. */
export const posthogProvider = (host, key, fetchImpl) => ({
  send: (event) => fetchImpl(`${host.replace(/\/$/, '')}/capture/`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      api_key: key,
      event: event.name,
      distinct_id: event.anonId,
      properties: { ...event.props, $process_person_profile: false, $ip: null },
    }),
    keepalive: true,
  }),
})
