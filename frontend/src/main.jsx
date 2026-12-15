import React from 'react'
import { createRoot } from 'react-dom/client'
import './styles/stone.css'
import './styles/screens.css'
import './styles/account.css'
import App from './App.jsx'
import Dungeon from './components/Dungeon.jsx'
import NativeLayer from './native/NativeLayer.jsx'
import { LanguageProvider } from './context/LanguageContext.jsx'
import { installInterfaceSounds } from './utils/sfx.js'
import { installSessionTracking } from './utils/monetization.js'

// What build this is (see vite.config.js): readable on the page as <html data-commit>
document.documentElement.dataset.commit = __APP_COMMIT__

installInterfaceSounds()
installSessionTracking()

createRoot(document.getElementById('root')).render(
	<React.StrictMode>
		<LanguageProvider>
			<Dungeon />
			<App />
			<NativeLayer />
		</LanguageProvider>
	</React.StrictMode>
)
