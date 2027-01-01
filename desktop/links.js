/* What the window may open. No Electron here: node --test reads it. */

const SITE = 'https://neverluckycardgame.vercel.app'

const parse = (url) => { try { return new URL(url) } catch { return null } }

/** Pages of the game itself: the only ones that open inside the window. */
const isGame = (url) => parse(url)?.origin === SITE

/** The address the page opens to ask this program to update itself (frontend/src/native/updateCheck.js). */
const isUpdate = (url) => url === `${SITE}/desktop/update`

/** The newest installer, for when the program cannot update itself. */
const INSTALLER = 'https://github.com/Matheus-Dimon/neverluckycardgame/releases/latest/download/NeverLucky-Setup.exe'

/** What may be handed to the system (browser, e-mail): never a file or another program's address. */
const isSafeOutside = (url) => ['https:', 'mailto:'].includes(parse(url)?.protocol)

module.exports = { INSTALLER, SITE, isGame, isSafeOutside, isUpdate }
