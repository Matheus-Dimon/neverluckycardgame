/* When the Android app takes the site's newest build, and when a player has to update before playing. No React, no plugin: node --test reads it. */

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
  if (!Array.isArray(latest?.files) || !latest.files.length) return false
  return isNewer({ latest, commit, builtAt }) && compareVersions(native, latest.minApp) >= 0
}

/** Whether the site has a newer build than the one running: another commit, built later (never back to an older one). */
export function isNewer({ latest, commit, builtAt }) {
  if (!latest || typeof latest.commit !== 'string' || latest.commit === commit || latest.commit === 'unknown') return false
  return Date.parse(latest.builtAt) > Date.parse(builtAt)
}

/**
 * What the player has to do before playing on, or null when this is the newest version:
 *   build     (app) download the newest build and start with it, here
 *   install   (app) the build needs a newer app: download and install it
 *   reinstall (app) that build did not start on this phone after every try: installing the app may
 *   reload    (Windows) the page was open since before the deploy: load it again
 *   shell     (Windows) the program itself has a newer version
 * native: the version of the Android app; shell: of the Windows program. One of them.
 */
export function updateNeeded({ latest, commit, builtAt, native = null, shell = null, tried = null }) {
  const newer = isNewer({ latest, commit, builtAt })
  if (shell) {
    if (newer) return 'reload'
    return latest?.desktop && compareVersions(shell, latest.desktop) < 0 ? 'shell' : null
  }
  if (!newer || !native) return null
  if (compareVersions(native, latest.minApp) < 0) return 'install'
  if (!triesLeft(tried, latest.commit)) return 'reinstall'
  return worthDownloading({ latest, commit, builtAt, native }) ? 'build' : null
}

/** Whether the notice may be passed over. Only where the way out failed: nobody is locked out of the game by it. */
export const mayGoOn = (kind, tried) => tried && (kind === 'shell' || kind === 'reinstall')

/** A build that did not start may only have met a busy phone: three tries, then it is left alone. tried: { commit, times }. */
export const triesLeft = (tried, commit) => tried?.commit !== commit || tried.times < 3

/** The list the updater plugin takes: it downloads only the files whose hash the app does not have. */
export const manifestOf = (latest, site) => latest.files.map(([name, hash]) => ({
  file_name: name,
  file_hash: hash,
  download_url: `${site}/${name.split('/').map(encodeURIComponent).join('/')}`,
}))
