import React, { createContext, useContext, useEffect, useRef, useState } from 'react'
import { useLanguage } from '../context/LanguageContext'
import music from '../SoundEffects/background.mp3'

const MusicContext = createContext(null)
const VOLUME = 0.15
const MUTED_KEY = 'neverlucky.musicOff'

/** Keeps the music playing across the screens. Each one decides where its MusicToggle goes. */
export function MusicProvider({ children }) {
  const audioRef = useRef(null)
  const [playing, setPlaying] = useState(false)

  const play = () => {
    audioRef.current.volume = VOLUME
    // The browser refuses until the player has touched the page
    audioRef.current.play().catch(err => console.log('Audio play error:', err))
  }

  const toggle = () => {
    if (playing) audioRef.current.pause()
    else play()
    localStorage.setItem(MUTED_KEY, playing ? '1' : '')
  }

  useEffect(() => {
    if (!localStorage.getItem(MUTED_KEY)) play()
  }, [])

  return (
    <MusicContext.Provider value={{ playing, toggle }}>
      <audio
        ref={audioRef}
        src={music}
        loop
        preload="none"
        onPlay={() => setPlaying(true)}
        onPause={() => setPlaying(false)}
      />
      {children}
    </MusicContext.Provider>
  )
}

export function MusicToggle({ className }) {
  const { playing, toggle } = useContext(MusicContext)
  const { t } = useLanguage()
  const label = t(playing ? 'gameUI.musicOff' : 'gameUI.musicOn')

  return (
    <button type="button" className={className} onClick={toggle} aria-label={label} title={label}>
      {playing ? '🔊' : '🔇'}
    </button>
  )
}
