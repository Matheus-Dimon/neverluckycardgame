/* When the Android app takes the site's newest build. No React, no plugin: node --test reads it. */

/** '2.10.0' against '2.9.3': negative, zero or positive. */
export function compareVersions(a, b) {
  const parts = (v) => String(v || '').split('.').map(n => parseInt(n, 10) || 0)
  const [x, y] = [parts(a), parts(b)]
  for (let i = 0; i < 3; i++) if ((x[i] || 0) !== (y[i] || 0)) return (x[i] || 0) - (y[i] || 0)
  return 0
}

/**
 * Whether the build described by the site's /app/latest.json should be downloaded.
 * commit, builtAt: the build running now. native: the version of the installed app, which has the
 * native pieces: a build that needs newer ones (minApp) waits for the update from the Play Store.
 */
export function worthDownloading({ latest, commit, builtAt, native }) {
  if (!latest || typeof latest.commit !== 'string' || !Array.isArray(latest.files) || !latest.files.length) return false
  if (latest.commit === commit || latest.commit === 'unknown') return false
  if (!(Date.parse(latest.builtAt) > Date.parse(builtAt))) return false // never back to an older one
  return compareVersions(native, latest.minApp) >= 0
}

/** A build that did not start may only have met a busy phone: three tries, then it is left alone. tried: { commit, times }. */
export const triesLeft = (tried, commit) => tried?.commit !== commit || tried.times < 3

/** The list the updater plugin takes: it downloads only the files whose hash the app does not have. */
export const manifestOf = (latest, site) => latest.files.map(([name, hash]) => ({
  file_name: name,
  file_hash: hash,
  download_url: `${site}/${name.split('/').map(encodeURIComponent).join('/')}`,
}))
