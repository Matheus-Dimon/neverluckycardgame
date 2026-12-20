/*
 * The public ids of Google AdSense, checked before anything is built with them. No React and no
 * import.meta: vite.config.js and node --test read it too.
 *
 * AdSense pays for ads, and only that. The skins are paid by the payment provider (Mercado Pago,
 * Pix), in the backend's payments package: the two never meet, and neither one's money passes
 * through this code. See docs/OPERACAO.md, "Para onde cai cada dinheiro".
 */

/** 'ca-pub-' and 16 digits, as AdSense shows it; 'pub-...' is accepted too. Anything else: null. */
export function adsenseClient(value) {
  const digits = /^(?:ca-)?pub-(\d{16})$/.exec((value || '').trim())?.[1]
  return digits ? `ca-pub-${digits}` : null
}

/** The number of an ad unit (data-ad-slot), or null. */
export const adsenseSlot = (value) => (/^\d{8,12}$/.test((value || '').trim()) ? value.trim() : null)

/** The line Google asks for in /ads.txt, with the owner's publisher id, or null without one. */
export function adsTxt(value) {
  const client = adsenseClient(value)
  return client && `google.com, ${client.slice(3)}, DIRECT, f08c47fec0942fa0\n`
}
