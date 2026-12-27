import React, { useEffect, useState } from 'react'
import { useLanguage } from '../../context/LanguageContext'
import Icon from '../../components/icons'
import LanguageButton from '../../components/LanguageButton'

/*
 * The portal's bar, fixed at the top: the logo, the sections, the language, the session as the server
 * confirmed it (App.jsx) and "Play now", always in sight. On a narrow screen the sections fold into a
 * menu; "Play now" stays out of it.
 */
const LINKS = [
  { key: 'game', route: 'portal', href: '/portal', id: 'game' },
  { key: 'news', route: 'news', href: '/news', id: 'news' },
  { key: 'roadmap', route: 'roadmap', href: '/roadmap', id: 'roadmap' },
  { key: 'downloads', route: 'download', href: '/download', id: 'downloads' },
  { key: 'community', href: '#community', id: 'community' },
]

export default function PortalBar({ user, onPlay, onLogin, onRegister, onAccount, onLogout, onSection }) {
  const { t } = useLanguage()
  const [open, setOpen] = useState(false)

  useEffect(() => {
    if (!open) return undefined
    const close = (event) => { if (event.key === 'Escape') setOpen(false) }
    window.addEventListener('keydown', close)
    return () => window.removeEventListener('keydown', close)
  }, [open])

  const go = (link) => (event) => {
    event.preventDefault()
    setOpen(false)
    if (link.route) onSection(link.route)
    if (link.key === 'game') window.scrollTo(0, 0)
    else document.getElementById(link.id)?.scrollIntoView({ block: 'start' })
  }

  return (
    <header className="portal-bar">
      <a className="portal-bar-logo" href="/portal" onClick={go(LINKS[0])} aria-label="NeverLucky">
        <span className="luz-half">Never</span><span className="trevas-half">Lucky</span>
      </a>

      <button type="button" className="btn btn-tool portal-bar-toggle" aria-expanded={open} aria-controls="portal-menu"
        aria-label={open ? t('portal.nav.close') : t('portal.nav.menu')} onClick={() => setOpen(!open)}>
        <Icon name={open ? 'close' : 'scroll'} />
      </button>

      <nav id="portal-menu" className={`portal-bar-menu ${open ? 'is-open' : ''}`} aria-label={t('portal.nav.label')}>
        <ul className="portal-bar-links">
          {LINKS.map(link => (
            <li key={link.key}><a href={link.href} onClick={go(link)}>{t(`portal.nav.${link.key}`)}</a></li>
          ))}
        </ul>
        <div className="portal-bar-session">
          <LanguageButton />
          {user ? (
            <>
              <span className="portal-bar-user"><Icon name="helm" /> {user.username}</span>
              <button type="button" className="btn btn-small" onClick={onAccount}>{t('portal.nav.account')}</button>
              <button type="button" className="btn btn-small" data-sfx="back" onClick={onLogout}>{t('portal.nav.logout')}</button>
            </>
          ) : (
            <>
              <button type="button" className="btn btn-small" onClick={onLogin}>{t('portal.nav.login')}</button>
              <button type="button" className="btn btn-small" onClick={onRegister}>{t('portal.nav.register')}</button>
            </>
          )}
        </div>
      </nav>

      <button type="button" className="btn btn-primary btn-small portal-bar-play" onClick={onPlay}>
        <Icon name="swords" /> {t('portal.nav.playNow')}
      </button>
    </header>
  )
}
