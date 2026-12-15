/*
 * The analytics of the game, as the build was configured (see analyticsCore.js for what is sent):
 *   VITE_ANALYTICS_PROVIDER=internal   our own server (it also needs ANALYTICS_ENABLED=true there)
 *   VITE_ANALYTICS_PROVIDER=posthog    with VITE_POSTHOG_KEY and, if not the US cloud, VITE_POSTHOG_HOST
 * Anything else, or a missing key: off, and the game is exactly the same.
 */
import { API_BASE_URL } from '../config/api.js'
import { createAnalytics, internalProvider, posthogProvider } from './analyticsCore.js'

function providerOfBuild() {
  const env = import.meta.env
  const send = (...args) => fetch(...args)
  switch (env.VITE_ANALYTICS_PROVIDER) {
    case 'internal':
      return internalProvider(API_BASE_URL, send)
    case 'posthog':
      return env.VITE_POSTHOG_KEY
        ? posthogProvider(env.VITE_POSTHOG_HOST || 'https://us.i.posthog.com', env.VITE_POSTHOG_KEY, send)
        : null
    default:
      return null
  }
}

const storage = typeof localStorage === 'undefined' ? null : localStorage
const newId = () => crypto.randomUUID?.() ?? `${Date.now().toString(36)}-${Math.random().toString(36).slice(2)}`

export const analytics = createAnalytics({ provider: providerOfBuild(), storage, newId })
