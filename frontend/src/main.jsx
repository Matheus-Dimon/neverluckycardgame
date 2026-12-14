import React from 'react'
import { createRoot } from 'react-dom/client'
import './styles/stone.css'
import './styles/screens.css'
import App from './App.jsx'
import Dungeon from './components/Dungeon.jsx'
import { LanguageProvider } from './context/LanguageContext.jsx'
import { installInterfaceSounds } from './utils/sfx.js'

installInterfaceSounds()

createRoot(document.getElementById('root')).render(
	<React.StrictMode>
		<LanguageProvider>
			<Dungeon />
			<App />
		</LanguageProvider>
	</React.StrictMode>
)
