/*
 * The Pix order still waiting for the bank, kept on the device so that coming back from the bank's
 * app finds it again even when Android closed the game meanwhile. Only the order number is kept:
 * whether it was paid is always asked to the server.
 */
const KEY = 'nl.pendingOrder'

export const pendingOrder = {
  get() {
    try {
      const value = JSON.parse(localStorage.getItem(KEY) || 'null')
      return value && Number.isFinite(value.id) && typeof value.productId === 'string' ? value : null
    } catch {
      return null
    }
  },
  set(id, productId) {
    try { localStorage.setItem(KEY, JSON.stringify({ id, productId })) } catch { /* private mode */ }
  },
  clear() {
    try { localStorage.removeItem(KEY) } catch { /* private mode */ }
  },
}
