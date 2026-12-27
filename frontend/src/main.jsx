import React from 'react'
import { createRoot } from 'react-dom/client'
import './styles/stone.css'
import './styles/screens.css'
import './styles/account.css'
import App from './App.jsx'
import Dungeon from './components/Dungeon.jsx'
import NativeLayer from './native/NativeLayer.jsx'
import { isNativeApp } from './native/platform.js'
import { LanguageProvider } from './context/LanguageContext.jsx'
import { installInterfaceSounds } from './utils/sfx.js'
import { installSessionTracking } from './utils/monetization.js'
import { watchStaleBuild } from './utils/staleBuild.js'
import { STUDIO } from './studio/flag.js'
import './choreography/device.js' // what the device can do, judged apart from the holograms

// What build this is (see vite.config.js): readable on the page as <html data-commit>
document.documentElement.dataset.commit = __APP_COMMIT__

watchStaleBuild() // a page open across a deploy reloads instead of failing
installInterfaceSounds()
installSessionTracking()

const draw = () => createRoot(document.getElementById('root')).render(
	<React.StrictMode>
		<LanguageProvider>
			<Dungeon />
			<App />
			<NativeLayer />
		</LanguageProvider>
	</React.StrictMode>
)

/*
 * In the Android app, a build downloaded last time starts now, before anything is drawn (see
 * native/liveUpdate.js). Whatever goes wrong there, or a search that takes too long, the game opens as
 * it is. Once the change begins nothing is drawn: this page is about to give way to the new one.
 */
async function openApp() {
	const updates = import('./native/liveUpdate.js')
	const late = new Promise(resolve => setTimeout(resolve, 4000, null))
	const build = await Promise.race([updates.then(u => u.downloadedBuild()), late]).catch(() => null)
	if (build && await updates.then(u => u.startBuild(build)).then(() => true, () => false)) return
	draw()
	updates.then(u => u.startLiveUpdate()).catch(() => {})
}

if (isNativeApp()) openApp()
else draw()

// Only in the studio's own build (npm run studio): the panel over the board
if (STUDIO) import('./studio/mount.jsx').then(({ mountStudio }) => mountStudio())
