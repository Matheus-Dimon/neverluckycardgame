import { CapacitorHttp } from '@capacitor/core'
import { App } from '@capacitor/app'
import { CapacitorUpdater } from '@capgo/capacitor-updater'
import { PUBLIC_SITE_URL } from './platform.js'
import { manifestOf, triesLeft, worthDownloading } from './updateRules.js'

/*
 * The Android app keeps up with the site by itself. Every deploy of the site writes /app/latest.json
 * (vite.config.js): the commit and the hash of every file. The app reads it when it opens and when it
 * comes back, downloads only the files that changed, and starts with them the next time it is
 * opened, never in the middle of a match. A build that does not manage to start is undone by the
 * plugin (no notifyAppReady in time) and given up after a few tries. What changes in the native part
 * (plugins, permissions, icon) still goes through the Play Store: see minAppVersion in package.json.
 *
 * Loaded only inside the app. Nothing is sent to anyone: the plugin's own service is off
 * (capacitor.config.json).
 */
const READY = 'nl_update_ready'
const TRIED = 'nl_update_tried'
const CHECK_EVERY = 30 * 60 * 1000
let checkedAt = 0
let checking = false

const read = (key) => JSON.parse(localStorage.getItem(key) || 'null')

/** Before the game is drawn: the build downloaded last time, or null when there is none to start. */
export async function downloadedBuild() {
  const saved = read(READY)
  if (!saved) return null
  localStorage.removeItem(READY) // tried once; the next check finds it again if it does not start now
  if (!(Date.parse(saved.builtAt) > Date.parse(__APP_BUILT_AT__))) return null // the store brought a newer one
  const { bundles } = await CapacitorUpdater.list()
  return bundles.find(b => b.id === saved.id && b.status !== 'error') || null
}

/** Reloads the page into that build. The plugin deletes one that does not start, so the tries are counted here. */
export async function startBuild({ id, version }) {
  const tried = read(TRIED)
  localStorage.setItem(TRIED, JSON.stringify({ commit: version, times: tried?.commit === version ? tried.times + 1 : 1 }))
  await CapacitorUpdater.set({ id })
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
    if (!triesLeft(read(TRIED), latest.commit)) return // it never starts on this phone: the next one may
    const { bundles } = await CapacitorUpdater.list()
    const next = bundles.find(b => b.version === latest.commit && b.status !== 'error') || await CapacitorUpdater.download({
      url: `${PUBLIC_SITE_URL}/app/latest.json`, version: latest.commit, manifest: manifestOf(latest, PUBLIC_SITE_URL),
    })
    localStorage.setItem(READY, JSON.stringify({ id: next.id, builtAt: latest.builtAt }))
    // Only the one running and the one waiting stay on the phone
    for (const old of bundles) {
      if (old.id !== next.id && old.id !== bundle.id) await CapacitorUpdater.delete({ id: old.id }).catch(() => {})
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
