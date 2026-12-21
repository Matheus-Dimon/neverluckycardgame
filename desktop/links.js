/* What the window may open. No Electron here: node --test reads it. */

const SITE = 'https://neverluckycardgame.vercel.app'

const parse = (url) => { try { return new URL(url) } catch { return null } }

/** Pages of the game itself: the only ones that open inside the window. */
const isGame = (url) => parse(url)?.origin === SITE

/** What may be handed to the system (browser, e-mail): never a file or another program's address. */
const isSafeOutside = (url) => ['https:', 'mailto:'].includes(parse(url)?.protocol)

module.exports = { SITE, isGame, isSafeOutside }
