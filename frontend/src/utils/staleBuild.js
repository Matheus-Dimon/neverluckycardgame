/*
 * Each deploy replaces the build's files: a page left open then asks for one that is gone, and Vite
 * raises vite:preloadError. Reloading gets the new build. Once a minute at most, and never offline,
 * so a network failure does not become a reload loop; the error screen keeps its button for that.
 */
const KEY = 'reloadedForBuild'
export const RETRY_AFTER_MS = 60_000

export function reloadStaleBuild({ storage, online, reload, now = Date.now() }) {
  if (!online) return false
  try {
    if (now - Number(storage.getItem(KEY) || 0) < RETRY_AFTER_MS) return false
    storage.setItem(KEY, String(now))
  } catch {
    return false // nowhere to remember it: nothing would stop a loop
  }
  reload()
  return true
}

export function watchStaleBuild(target = window) {
  target.addEventListener('vite:preloadError', () => reloadStaleBuild({
    storage: target.sessionStorage,
    online: target.navigator.onLine,
    reload: () => target.location.reload(),
  }))
}
