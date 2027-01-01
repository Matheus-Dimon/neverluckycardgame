import React, { useEffect, useRef, useState } from 'react'
import { useLanguage } from '../context/LanguageContext'
import { findUpdate, opensOutside, startUpdate, versionNow } from '../native/updateCheck.js'
import { isInstalled, onResume } from '../native/platform.js'
import { mayGoOn } from '../native/updateRules.js'
import Icon from './icons.jsx'
import '../styles/native.css'

// Going from screen to screen does not ask the site again before this
const ASK_AGAIN_AFTER = 5 * 60 * 1000

/**
 * In the app and in the Windows program: who is not on the newest version is told so on logging in (and
 * on coming back to the menus of a game left open), and updates before playing, so that nobody plays
 * by other rules. free: nothing is going on that it would interrupt (a match, a deck being made).
 */
export default function UpdateGate({ free }) {
  const { t } = useLanguage()
  const [update, setUpdate] = useState(null) // { kind, version }
  const [phase, setPhase] = useState('idle') // 'idle' | 'working' | 'failed'
  const [percent, setPercent] = useState(0)
  const [tried, setTried] = useState(false)
  const [passed, setPassed] = useState(false)
  const askedAt = useRef(0)

  useEffect(() => {
    if (!free || !isInstalled()) return undefined
    const ask = async () => {
      if (Date.now() - askedAt.current < ASK_AGAIN_AFTER) return
      askedAt.current = Date.now()
      const found = await findUpdate()
      if (found) setUpdate(found)
    }
    ask()
    return onResume(ask)
  }, [free])

  if (!update || !free || passed) return null
  const { kind, version } = update
  const outside = opensOutside(kind)
  const now = versionNow(kind)

  const go = async () => {
    setTried(true)
    setPercent(0)
    if (!outside) setPhase('working')
    try {
      await startUpdate(kind, setPercent)
    } catch (error) {
      console.error('Failed to update:', error)
      setPhase('failed')
    }
  }

  return (
    <div className="update-gate" role="alertdialog" aria-modal="true" aria-labelledby="update-title" aria-describedby="update-text">
      <div className="panel update-card">
        <h2 id="update-title"><Icon name="star" /> {t('update.title')}</h2>
        <p id="update-text">{t(kind === 'shell' ? 'update.shell' : 'update.must')}</p>
        {version && version !== now && <p className="update-versions">{t('update.versions', { now, next: version })}</p>}
        {outside && <p className="update-note">{t('update.outside')}</p>}
        {phase === 'working' && (
          <div role="status">
            <p className="update-note">
              {kind === 'shell' ? t('update.shellWorking') : percent > 0 ? t('update.percent', { percent }) : t('update.working')}
            </p>
            {percent > 0 && <div className="bar"><i style={{ width: `${percent}%` }} /></div>}
          </div>
        )}
        {phase === 'failed' && <p className="update-failed" role="alert">{t('update.failed')}</p>}
        {/* The program answers nothing back: its button stays, to ask again */}
        <button type="button" className="btn btn-primary btn-wide" autoFocus disabled={phase === 'working' && kind !== 'shell'} onClick={go}>
          {t(phase === 'failed' ? 'update.again' : outside ? 'update.download' : 'update.now')}
        </button>
        {mayGoOn(kind, tried) && <button type="button" className="link-button" onClick={() => setPassed(true)}>{t('update.anyway')}</button>}
      </div>
    </div>
  )
}
