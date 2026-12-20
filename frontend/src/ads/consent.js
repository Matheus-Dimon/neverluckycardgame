/*
 * What this browser answered about ads, before anything of Google's is loaded:
 *   personalized   ads chosen by the person's interests
 *   common         ads that are not (Google still uses cookies to count and to stop fraud)
 *   null           not answered: no ad, no script and no cookie
 * In the EEA, the United Kingdom and Switzerland, Google also requires its own certified message
 * (AdSense > Privacy & messaging), which comes with its script: see docs/lancamento/adsense.md.
 */
export const CONSENT_KEY = 'nl.ads.consent'
const CHOICES = ['personalized', 'common']

export function createConsent(storage) {
  const listeners = new Set()
  const read = () => {
    try {
      const value = storage?.getItem(CONSENT_KEY)
      return CHOICES.includes(value) ? value : null
    } catch { return null }
  }
  let choice = read()
  return {
    get: () => choice,
    /** A choice, or null to be asked again. */
    set(value) {
      choice = CHOICES.includes(value) ? value : null
      try {
        if (choice) storage?.setItem(CONSENT_KEY, choice)
        else storage?.removeItem(CONSENT_KEY)
      } catch { /* private mode: it lasts until the page closes */ }
      listeners.forEach(listener => listener())
    },
    subscribe(listener) {
      listeners.add(listener)
      return () => listeners.delete(listener)
    },
  }
}

export const adConsent = createConsent(typeof localStorage === 'undefined' ? null : localStorage)
