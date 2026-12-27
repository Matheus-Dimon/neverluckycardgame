import React, { createContext, useContext, useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { useLanguage } from '../context/LanguageContext'
import { sfx } from '../utils/sfx'
import { duckEnded, duckLevel } from '../utils/sfxMix'
import Icon from './icons'
import { hologramSettings } from '../holograms/index.js'
import menu from '../SoundEffects/background.mp3'
import battle from '../SoundEffects/battle.mp3'
import { SPEEDS, TALK, VOICE_LANGUAGES, combatSettings } from '../choreography/settings.js'

const MusicContext = createContext(null)
const LOUDEST = 0.3 // at the slider's maximum; the track is much louder than the effects
const MUTED_KEY = 'neverlucky.musicOff'
const VOLUME_KEY = 'neverlucky.musicVolume'

const TRACKS = { menu, battle }
const FADE_MS = 1500

/**
 * Keeps the music playing across the screens, and lowers it under the loudest effects.
 * The battlefield has its own track: one fades into the other, and the old one only leaves once the
 * new one really plays.
 */
export function MusicProvider({ inBattle = false, children }) {
  const audios = useRef({})
  const share = useRef({ menu: 0, battle: 0 }) // of the volume, while one track gives way to the other
  const duck = useRef(1)
  const fading = useRef(null)
  const track = inBattle ? 'battle' : 'menu'
  const current = useRef(track)
  const [playing, setPlaying] = useState(false)
  const [volume, setVolume] = useState(() => Number(localStorage.getItem(VOLUME_KEY) ?? 0.5))
  const volumeRef = useRef(volume)
  volumeRef.current = volume

  const applyVolume = () => {
    for (const name in TRACKS) {
      audios.current[name].volume = volumeRef.current * LOUDEST * duck.current * share.current[name]
    }
  }

  const settle = () => {
    clearInterval(fading.current)
    for (const name in TRACKS) {
      share.current[name] = name === current.current ? 1 : 0
      if (name !== current.current) audios.current[name].pause()
    }
    applyVolume()
  }

  const fadeToCurrent = () => {
    clearInterval(fading.current)
    const from = { ...share.current }
    const start = performance.now()
    fading.current = setInterval(() => {
      const done = Math.min(1, (performance.now() - start) / FADE_MS)
      if (done === 1) return settle()
      for (const name in TRACKS) {
        const to = name === current.current ? 1 : 0
        share.current[name] = from[name] + (to - from[name]) * done
      }
      applyVolume()
    }, 50)
  }

  // The browser refuses until the player has touched the page
  const play = (then) => {
    const name = current.current
    audios.current[name].play()
      .then(() => { if (name === current.current) then() })
      .catch(err => console.log('Audio play error:', err))
  }

  const toggle = () => {
    if (playing) {
      clearInterval(fading.current)
      for (const name in TRACKS) audios.current[name].pause()
      setPlaying(false)
    } else {
      share.current[current.current] = 1
      applyVolume()
      play(settle)
    }
    localStorage.setItem(MUTED_KEY, playing ? '1' : '')
  }

  const changeVolume = (value) => {
    setVolume(value)
    localStorage.setItem(VOLUME_KEY, value)
  }

  useEffect(() => {
    share.current[current.current] = 1
    applyVolume()
    if (!localStorage.getItem(MUTED_KEY)) play(settle)
    return () => clearInterval(fading.current)
  }, [])

  useEffect(() => {
    if (current.current === track) return
    current.current = track
    if (track === 'battle') audios.current.battle.currentTime = 0 // every match starts at its first bar
    if (playing) play(fadeToCurrent)
  }, [track])

  useEffect(applyVolume, [volume])

  useEffect(() => {
    let ducks = []
    let timer = null
    const now = () => performance.now() / 1000
    const follow = () => {
      const t = now()
      ducks = ducks.filter(d => !duckEnded(d, t))
      duck.current = duckLevel(ducks, t)
      applyVolume()
      if (!ducks.length) {
        clearInterval(timer)
        timer = null
      }
    }
    const stop = sfx.onDuck((ms, level) => {
      ducks.push({ at: now(), ms, level })
      timer ||= setInterval(follow, 30)
    })
    return () => {
      stop()
      clearInterval(timer)
    }
  }, [])

  return (
    <MusicContext.Provider value={{ playing, toggle, volume, changeVolume }}>
      {Object.entries(TRACKS).map(([name, src]) => (
        <audio
          key={name}
          ref={element => { if (element) audios.current[name] = element }}
          src={src}
          loop
          preload="none"
          onPlay={() => setPlaying(true)}
          onPause={() => { if (name === current.current) setPlaying(false) }}
        />
      ))}
      {children}
    </MusicContext.Provider>
  )
}

/** One kind of sound: on or off, and how loud. */
function Channel({ icon, name, on, toggle, volume, onVolume, onRelease }) {
  return (
    <div>
      <button type="button" className="btn btn-tool" aria-pressed={on} aria-label={name} onClick={toggle}>
        <Icon name={on ? icon : 'mute'} />
      </button>
      <strong>{name}</strong>
      <input
        type="range" min="0" max="1" step="0.05" value={volume} disabled={!on} aria-label={name}
        onChange={event => onVolume(Number(event.target.value))}
        onPointerUp={onRelease}
      />
    </div>
  )
}

/** How the fights are shown: their speed, the shake, the balloons, how often units talk, the voices' language. */
function CombatOptions({ t }) {
  const [, redraw] = useState(0)
  useEffect(() => combatSettings.subscribe(() => redraw(n => n + 1)), [])
  const now = combatSettings.all
  const choice = (name, options) => (
    <label>
      <span>{t(`gameUI.combat.${name}`)}</span>
      <select value={now[name]} onChange={event => combatSettings.set({ [name]: event.target.value })}>
        {options.map(option => <option key={option} value={option}>{t(`gameUI.combat.${name}_${option}`)}</option>)}
      </select>
    </label>
  )
  const toggle = (name) => (
    <label>
      <span>{t(`gameUI.combat.${name}`)}</span>
      <input type="checkbox" checked={now[name] !== false} onChange={event => combatSettings.set({ [name]: event.target.checked })} />
    </label>
  )
  return (
    <div className="combat-options">
      <strong>{t('gameUI.combat.title')}</strong>
      {choice('speed', Object.keys(SPEEDS))}
      {choice('talk', Object.keys(TALK))}
      {choice('voiceLanguage', VOICE_LANGUAGES)}
      {toggle('subtitles')}
      {toggle('shake')}
    </div>
  )
}

/** The button that opens the sound panel. Music and effects are set, and remembered, apart. */
export function SoundToggle({ className = '' }) {
  const musicPlayer = useContext(MusicContext) // null before entering the game: only the effects exist
  const { t } = useLanguage()
  const [open, setOpen] = useState(false)
  const [, redraw] = useState(0)
  const button = useRef(null)
  const panel = useRef(null)

  useEffect(() => sfx.subscribe(() => redraw(n => n + 1)), [])
  useEffect(() => hologramSettings.subscribe(() => redraw(n => n + 1)), [])

  useEffect(() => {
    if (!open) return
    const close = (event) => {
      if (event.type === 'keydown' ? event.key === 'Escape'
        : !panel.current?.contains(event.target) && !button.current?.contains(event.target)) setOpen(false)
    }
    document.addEventListener('pointerdown', close)
    document.addEventListener('keydown', close)
    return () => {
      document.removeEventListener('pointerdown', close)
      document.removeEventListener('keydown', close)
    }
  }, [open])

  const { muted, volume } = sfx.settings
  const silent = muted && !musicPlayer?.playing

  return (
    <>
      <button
        ref={button} type="button" className={`btn btn-tool ${className}`}
        aria-expanded={open} aria-label={t('gameUI.sound')} title={t('gameUI.sound')}
        onClick={() => setOpen(!open)}
      >
        <Icon name={silent ? 'mute' : 'sound'} />
      </button>
      {open && createPortal(
        <div ref={panel} className="panel sound-panel" role="dialog" aria-label={t('gameUI.sound')}>
          {musicPlayer && (
            <Channel
              icon="lute" name={t('gameUI.music')} on={musicPlayer.playing} toggle={musicPlayer.toggle}
              volume={musicPlayer.volume} onVolume={musicPlayer.changeVolume}
            />
          )}
          <Channel
            icon="sound" name={t('gameUI.effects')} on={!muted} toggle={() => sfx.set({ muted: !muted })}
            volume={volume} onVolume={value => sfx.set({ volume: value })} onRelease={() => sfx.play('meleeHit')}
          />
          <Channel
            icon="mask" name={t('gameUI.voices')} on={!sfx.settings.voice.muted} toggle={() => sfx.set({ voice: { muted: !sfx.settings.voice.muted } })}
            volume={sfx.settings.voice.volume} onVolume={value => sfx.set({ voice: { volume: value } })}
          />
          <Channel
            icon="cards" name={t('gameUI.interface')} on={!sfx.settings.ui.muted} toggle={() => sfx.set({ ui: { muted: !sfx.settings.ui.muted } })}
            volume={sfx.settings.ui.volume} onVolume={value => sfx.set({ ui: { volume: value } })} onRelease={() => sfx.play('select')}
          />
          <CombatOptions t={t} />
          <div className="holo-setting">
            <button
              type="button" className="btn btn-tool" aria-pressed={hologramSettings.on}
              aria-label={t('gameUI.holograms')} onClick={() => hologramSettings.set(!hologramSettings.on)}
            >
              <Icon name={hologramSettings.on ? 'eye' : 'mute'} />
            </button>
            <strong>{t('gameUI.holograms')}</strong>
            <small>{t(hologramSettings.on ? 'gameUI.hologramsOn' : hologramSettings.autoOff ? 'gameUI.hologramsAutoOffShort' : 'gameUI.hologramsOff')}</small>
          </div>
        </div>,
        document.body
      )}
    </>
  )
}
