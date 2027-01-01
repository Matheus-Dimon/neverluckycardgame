import { DOWNLOAD_LINKS } from '../config/links.js'
import { PUBLIC_SITE_URL, isDesktopApp, isNativeApp, openExternal } from './platform.js'
import { compareVersions, updateNeeded } from './updateRules.js'

/*
 * Whether the installed game (the Android app or the Windows program) is the newest one, and how each
 * gets there. The app reads /app/latest.json (liveUpdate.js); the program, which shows the live site,
 * reads /version.json: the build on the air and the newest version of the program.
 */

/** The version of the Windows program showing the page, from its user agent (desktop/main.js). */
export const shellVersion = (agent = navigator.userAgent) => / NeverLuckyDesktop\/([\d.]+)/.exec(agent)?.[1] || null

// The programs from this version on update themselves when the page opens this address (desktop/links.js)
const SELF_UPDATING_SHELL = '1.0.4'
const SHELL_UPDATE_URL = `${PUBLIC_SITE_URL}/desktop/update`

/** { kind, version }, or null when this is the newest version or nobody can tell (no connection). */
export async function findUpdate() {
  try {
    if (isNativeApp()) return await (await import('./liveUpdate.js')).pendingUpdate()
    if (!isDesktopApp()) return null
    const latest = await (await fetch(`/version.json?t=${Date.now()}`, { cache: 'no-store' })).json()
    const kind = updateNeeded({ latest, commit: __APP_COMMIT__, builtAt: __APP_BUILT_AT__, shell: shellVersion() })
    return kind && { kind, version: kind === 'shell' ? latest.desktop : latest.version }
  } catch {
    return null
  }
}

/** The version running now, of what `kind` would update. */
export const versionNow = (kind) => (kind === 'shell' ? shellVersion() : __APP_VERSION__)

/** Whether the update is an installer the player opens, outside the game. */
export const opensOutside = (kind) => kind === 'install' || kind === 'reinstall'
  || (kind === 'shell' && compareVersions(shellVersion(), SELF_UPDATING_SHELL) < 0)

/** Starts the update. The ones made here end with the game opening again; throws when they fail. */
export async function startUpdate(kind, onProgress) {
  if (kind === 'build') await (await import('./liveUpdate.js')).updateNow(onProgress)
  else if (kind === 'reload') window.location.reload()
  else if (kind === 'shell') await openExternal(opensOutside(kind) ? DOWNLOAD_LINKS.windows : SHELL_UPDATE_URL)
  else await openExternal(DOWNLOAD_LINKS.play || DOWNLOAD_LINKS.apk)
}
