import React, { useEffect, useState, useSyncExternalStore } from 'react'
import { useLanguage } from '../context/LanguageContext'
import { useCosmetics, cosmetics } from '../utils/cosmetics'
import { itemOf } from '../utils/cosmeticLook.js'
import { EMOTE_WAIT, emotes, emotesOf } from '../utils/emotes.js'
import { gameAPI } from '../utils/api'
import EmoteEmblem from './EmoteEmblem.jsx'
import Icon from './icons.jsx'
import '../styles/emotes.css'

let lastUsed = 0

/** The emotes at hand in a match. gameId: the online match, where the other player sees them too. */
export default function EmotePanel({ gameId = null, onClose }) {
  const { t, language } = useLanguage()
  const { catalog, owned } = useCosmetics()
  const muted = useSyncExternalStore(emotes.subscribe, () => emotes.muted)
  const [wait, setWait] = useState(() => Math.max(0, lastUsed + EMOTE_WAIT - Date.now()))

  useEffect(() => {
    cosmetics.loadCatalog().catch(() => {})
    cosmetics.loadMine().catch(() => {}) // offline: the free ones are still there
  }, [])
  useEffect(() => {
    if (!wait) return
    const timer = setTimeout(() => setWait(0), wait)
    return () => clearTimeout(timer)
  }, [wait])

  const use = (id) => {
    if (Date.now() < lastUsed + EMOTE_WAIT) return
    lastUsed = Date.now()
    emotes.show('player1', id)
    if (gameId) gameAPI.emote(gameId, id).catch(() => {}) // only a gesture: nothing to try again
    onClose()
  }

  return (
    <div className="emote-panel panel" role="dialog" aria-label={t('emotes.title')}>
      <div className="emote-grid">
        {emotesOf(catalog, owned).map(id => {
          const name = itemOf(catalog, id)?.name
          return (
            <button key={id} type="button" className="emote-choice" data-sfx="none" disabled={wait > 0} onClick={() => use(id)}>
              <EmoteEmblem id={id} />
              <span>{name?.[language] || name?.pt || t(`emotes.free.${id}`)}</span>
            </button>
          )
        })}
      </div>
      {gameId && (
        <button type="button" className="btn btn-small emote-mute" aria-pressed={muted} onClick={() => emotes.mute(!muted)}>
          <Icon name={muted ? 'mute' : 'eye'} /> {t(muted ? 'emotes.unmute' : 'emotes.mute')}
        </button>
      )}
    </div>
  )
}
