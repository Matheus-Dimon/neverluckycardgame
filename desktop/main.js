/*
 * NeverLucky for Windows: the site in a window of its own. The game is always the one that is live
 * (every deploy of the site is already the new version here, with nothing to install); what updates
 * through the installer is only this shell, by itself, from the GitHub releases
 * (.github/workflows/desktop.yml). On logging in, the page tells whoever has an older version and asks
 * for the update, by opening an address that never leaves here (isUpdate).
 *
 * The page is an ordinary web page: no Node, no preload, sandboxed, and only the game's own address
 * opens in it; every other link goes to the system's browser.
 */
const { app, BrowserWindow, Menu, session, shell } = require('electron')
const { autoUpdater } = require('electron-updater')
const path = require('node:path')
const { INSTALLER, SITE, isGame, isSafeOutside, isUpdate } = require('./links.js')

const UPDATE_EVERY = 4 * 60 * 60 * 1000
const ALLOWED = new Set(['clipboard-sanitized-write', 'fullscreen'])
let win = null

const openOutside = (url) => { if (isSafeOutside(url)) shell.openExternal(url) }

/** The player asked to update: downloads the newest version, closes, installs it and opens again. */
let updating = false
async function updateNow() {
  if (updating) return
  updating = true
  try {
    const found = app.isPackaged ? await autoUpdater.checkForUpdates() : null
    if (!found?.isUpdateAvailable) throw new Error('No update to download')
    await found.downloadPromise
    autoUpdater.quitAndInstall(true, true)
  } catch {
    openOutside(INSTALLER) // by hand, then
  } finally {
    updating = false
    win?.setProgressBar(-1)
  }
}

function createWindow() {
  win = new BrowserWindow({
    width: 1366, height: 820, minWidth: 420, minHeight: 600,
    title: 'NeverLucky', backgroundColor: '#0d0b0a', autoHideMenuBar: true, show: false,
    webPreferences: { nodeIntegration: false, contextIsolation: true, sandbox: true, spellcheck: false },
  })
  win.once('ready-to-show', () => win.show())
  win.on('closed', () => { win = null })

  const page = win.webContents
  // The site reads this to leave out the ads and the download link (frontend/src/native/platform.js)
  page.setUserAgent(`${page.getUserAgent()} NeverLuckyDesktop/${app.getVersion()}`)
  page.setWindowOpenHandler(({ url }) => {
    if (isUpdate(url) && isGame(page.getURL())) updateNow()
    else openOutside(url)
    return { action: 'deny' }
  })
  page.on('will-navigate', (event, url) => {
    if (isGame(url)) return
    event.preventDefault()
    openOutside(url)
  })
  // No connection: a page of this program, whose button tries the site again
  page.on('did-fail-load', (_event, code, _text, _url, isMainFrame) => {
    if (isMainFrame && code !== -3) win?.loadFile(path.join(__dirname, 'offline.html')) // -3: another page took its place
  })
  page.on('before-input-event', (event, input) => {
    if (input.type !== 'keyDown') return
    if (input.key === 'F11') { win.setFullScreen(!win.isFullScreen()); event.preventDefault() }
    if (input.key === 'F5') { win.loadURL(SITE); event.preventDefault() }
  })
  win.loadURL(SITE)
}

// One window: opening the program again brings it to the front
if (!app.requestSingleInstanceLock()) app.quit()
else {
  app.on('second-instance', () => {
    if (!win) return
    if (win.isMinimized()) win.restore()
    win.focus()
  })
  app.on('window-all-closed', () => app.quit())
  app.whenReady().then(() => {
    Menu.setApplicationMenu(null)
    session.defaultSession.setPermissionRequestHandler((_page, permission, answer) => answer(ALLOWED.has(permission)))
    session.defaultSession.setPermissionCheckHandler((_page, permission) => ALLOWED.has(permission))
    createWindow()
    // Downloaded in the background and installed when the program is closed; a failure waits for the next check
    if (app.isPackaged) {
      const check = () => autoUpdater.checkForUpdates().catch(() => {})
      autoUpdater.on('error', () => {})
      autoUpdater.on('download-progress', ({ percent }) => { if (updating) win?.setProgressBar(percent / 100) })
      check()
      setInterval(check, UPDATE_EVERY)
    }
  })
}
