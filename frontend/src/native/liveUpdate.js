import { CapacitorHttp } from '@capacitor/core'
import { App } from '@capacitor/app'
import { CapacitorUpdater } from '@capgo/capacitor-updater'
import { PUBLIC_SITE_URL } from './platform.js'
import { manifestOf, worthDownloading } from './updateRules.js'

/*
 * The Android app keeps up with the site by itself. Every deploy of the site writes /app/latest.json
 * (vite.config.js): the commit and the hash of every file. The app reads it when it opens and when it
 * comes back, downloads only the files that changed, and starts with them the next time it is
 * opened, never in the middle of a match. A build that does not manage to start is undone by the
 * plugin (no notifyAppReady in time), and is not tried again. What changes in the native part
 * (plugins, permissions, icon) still goes through the Play Store: see minAppVersion in package.json.
 *
 * Loaded only inside the app. Nothing is sent to anyone: the plugin's own service is off
 * (capacitor.config.json).
 */
const READY = 'nl_update_ready'
const CHECK_EVERY = 30 * 60 * 1000
let checkedAt = 0
let checking = false

/** Before the game is drawn: starts the build downloaded last time. True when the page is about to reload into it. */
export async function applyDownloaded() {
  const saved = localStorage.getItem(READY)
  if (!saved) return false
  localStorage.removeItem(READY) // tried once
  const { id, builtAt } = JSON.parse(saved)
  if (!(Date.parse(builtAt) > Date.parse(__APP_BUILT_AT__))) return false // the store brought a newer one
  const { bundles } = await CapacitorUpdater.list()
  if (!bundles.some(b => b.id === id && b.status !== 'error')) return false
  await CapacitorUpdater.set({ id })
  return true
}

async function check() {
  if (checking || Date.now() - checkedAt < CHECK_EVERY) return
  checking = true
  try {
    const answer = await CapacitorHttp.get({
      url: `${PUBLIC_SITE_URL}/app/latest.json`, params: { t: String(Date.now()) }, responseType: 'json', connectTimeout: 15000, readTimeout: 15000,
    })
    const latest = typeof answer.data === 'string' ? JSON.parse(answer.data) : answer.data
    checkedAt = Date.now()
    const { native, bundle } = await CapacitorUpdater.current()
    if (!worthDownloading({ latest, commit: __APP_COMMIT__, builtAt: __APP_BUILT_AT__, native })) return
    const { bundles } = await CapacitorUpdater.list()
    let next = bundles.find(b => b.version === latest.commit)
    if (next?.status === 'error') return // it did not start last time
    next ||= await CapacitorUpdater.download({
      url: `${PUBLIC_SITE_URL}/app/latest.json`, version: latest.commit, manifest: manifestOf(latest, PUBLIC_SITE_URL),
    })
    localStorage.setItem(READY, JSON.stringify({ id: next.id, builtAt: latest.builtAt }))
    // Only the one running and the one waiting stay on the phone (a failed one stays listed, not to be tried again)
    for (const old of bundles) {
      if (old.id !== next.id && old.id !== bundle.id && old.status !== 'error') await CapacitorUpdater.delete({ id: old.id }).catch(() => {})
    }
  } catch {
    /* offline, or the site changed in the middle of the download: the next check tries again */
  } finally {
    checking = false
  }
}

/** Once the game is on the screen: this build works, and the next one may be looked for. */
export async function startLiveUpdate() {
  await CapacitorUpdater.notifyAppReady()
  setTimeout(check, 5000)
  App.addListener('resume', check)
}
