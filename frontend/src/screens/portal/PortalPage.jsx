import React, { useEffect, useRef, useState } from 'react'
import { useLanguage } from '../../context/LanguageContext'
import Icon from '../../components/icons'
import LegalLinks from '../../components/LegalLinks'
import { Portrait } from '../../components/PixelArt'
import { HERO_FACES } from './heroes'
import { COMMUNITY_LINKS, DOWNLOAD_LINKS } from '../../config/links'
import { systemOf } from './system'
import { PortalNews, PortalPoll } from './PortalLive'
import PortalBar from './PortalBar'
import { portalEvents } from './events'
import { setPortalHead } from './head'
import '../../styles/portal.css'

/*
 * The game's front door on the web: where every player starts. It loads none of the game (no board,
 * no holograms, no Pixi, no voices): the game comes only when "Play" is pressed (App.jsx). The news
 * and the poll come from the server; with the server asleep or down they stay hidden, and the rest of
 * the page (playing, downloading) works all the same.
 *
 * section: the part its address opens on (/news, /roadmap, /download), or none for the top.
 */
export const SECTIONS = { news: 'news', roadmap: 'roadmap', download: 'downloads' }

export default function PortalPage({ section, user, onPlay, onLogin, onRegister, onAccount, onLogout, onOpenLegal, onSection, onWarmGame }) {
  const { t, language } = useLanguage()
  const system = systemOf(typeof navigator === 'undefined' ? '' : navigator.userAgent)
  const main = useRef(null)

  useEffect(() => { portalEvents.arrived(section) }, []) // eslint-disable-line react-hooks/exhaustive-deps
  // Each address with its own title, description and canonical address, in the language in use
  useEffect(() => { setPortalHead(section, t) }, [section, language]) // eslint-disable-line react-hooks/exhaustive-deps

  // Opened by the address of a section, the page starts there; back at /portal or /, at the top
  useEffect(() => {
    const id = SECTIONS[section]
    const target = id && document.getElementById(id)
    if (target) target.scrollIntoView({ block: 'start' })
    else window.scrollTo(0, 0)
  }, [section])

  const play = (where) => { portalEvents.play(where); onPlay() }
  // Leaving the portal (the game, a login page) gives the page back the game's own title
  useEffect(() => () => { document.title = 'NeverLucky Card Game' }, [])

  return (
    <div className="portal">
      <a className="portal-skip" href="#main" onClick={(event) => { event.preventDefault(); main.current?.focus() }}>{t('portal.skip')}</a>
      <PortalBar user={user} onPlay={() => play('bar')} onLogin={onLogin} onRegister={onRegister}
        onAccount={onAccount} onLogout={onLogout} onSection={onSection} />

      <main id="main" ref={main} tabIndex={-1}>
        <section className="portal-hero" id="game" aria-labelledby="portal-title">
          <div className="portal-hero-heroes" aria-hidden="true">
            {HERO_FACES.map(hero => <Portrait key={hero.id} who={hero.portrait} mood={hero.mood} className="portal-hero-face" />)}
          </div>
          <h1 id="portal-title" className="portal-logo">
            <span className="luz-half">Never</span><span className="trevas-half">Lucky</span>
          </h1>
          <p className="portal-slogan carved">{t('portal.hero.slogan')}</p>
          <p className="portal-lead">{t('portal.hero.lead')}</p>

          <div className="portal-start" role="group" aria-label={t('portal.hero.start')}>
            <StartButton icon="swords" title={t('portal.hero.browser')} note={t('portal.hero.browserNote')}
              mine={system === 'other'} onClick={() => play('hero')} onWarm={user ? onWarmGame : null} t={t} grand />
            <StartLink icon="chest" title={t('portal.hero.windows')} note={t('portal.hero.windowsNote')}
              href={DOWNLOAD_LINKS.windows} platform="windows" mine={system === 'windows'} t={t} />
            <StartLink icon="cards" title={t('portal.hero.android')} note={t('portal.hero.androidNote')}
              href={DOWNLOAD_LINKS.apk} platform="apk" mine={system === 'android'} t={t} />
          </div>
        </section>

        <section className="portal-section" aria-labelledby="pillars-title">
          <h2 id="pillars-title" className="carved">{t('portal.pillars.title')}</h2>
          <p className="portal-section-lead">{t('portal.pillars.lead')}</p>
          <div className="portal-grid three">
            {t('portal.pillars.items').map((item, n) => (
              <article key={item.title} className="portal-card panel-flat">
                <span className="portal-pillar-mark" aria-hidden="true">{['I', 'II', 'III'][n]}</span>
                <h3>{item.title}</h3>
                <p>{item.text}</p>
              </article>
            ))}
          </div>
        </section>

        <HeroesSection />

        <section className="portal-section" aria-labelledby="modes-title">
          <h2 id="modes-title" className="carved">{t('portal.modes.title')}</h2>
          <div className="portal-grid modes">
            {t('portal.modes.items').map(mode => (
              <article key={mode.title} className="portal-mode panel-flat">
                <h3><Icon name={mode.icon} />{mode.title}</h3>
                <p>{mode.text}</p>
              </article>
            ))}
          </div>
        </section>

        <section className="portal-section" id="news" aria-labelledby="news-title">
          <PortalNews titleId="news-title" />
        </section>

        <section className="portal-section" id="roadmap" aria-labelledby="roadmap-title">
          <h2 id="roadmap-title" className="carved">{t('portal.roadmap.title')}</h2>
          <p className="portal-section-lead">{t('portal.roadmap.lead')}</p>
          <ol className="portal-roadmap">
            {t('portal.roadmap.phases').map((phase, n) => (
              <li key={phase.name} className={`portal-phase panel-flat ${n === 0 ? 'is-now' : ''}`}>
                <h3>{phase.name}</h3>
                <ul>{phase.items.map(item => <li key={item}>{item}</li>)}</ul>
              </li>
            ))}
          </ol>
        </section>

        <section className="portal-section" aria-labelledby="poll-title">
          <PortalPoll titleId="poll-title" user={user} onRegister={onRegister} />
        </section>

        <DownloadsSection system={system} onPlay={() => play('downloads')} />

        <section className="portal-section" id="account" aria-labelledby="account-title">
          <div className="portal-account panel-flat">
            <div>
              <h2 id="account-title" className="carved">{t('portal.account.title')}</h2>
              <p className="portal-section-lead">{t('portal.account.lead')}</p>
              <ul className="portal-keeps">{t('portal.account.keeps').map(item => <li key={item}><Icon name="check" />{item}</li>)}</ul>
            </div>
            <div className="portal-account-actions">
              {user ? (
                <button type="button" className="btn btn-primary" onClick={onAccount}>{t('portal.account.manage')}</button>
              ) : (
                <>
                  <button type="button" className="btn btn-primary" onClick={onRegister}>{t('portal.account.create')}</button>
                  <button type="button" className="btn" onClick={onLogin}>{t('portal.account.login')}</button>
                </>
              )}
            </div>
          </div>
        </section>

        <CommunitySection />

        <section className="portal-section" aria-labelledby="faq-title">
          <h2 id="faq-title" className="carved">{t('portal.faq.title')}</h2>
          <div className="portal-faq">
            {t('portal.faq.items').map(item => (
              <details key={item.q} className="panel-flat">
                <summary>{item.q}</summary>
                <p>{item.a}</p>
              </details>
            ))}
          </div>
        </section>

        <section className="portal-final" aria-labelledby="final-title">
          <h2 id="final-title" className="carved">{t('portal.final.title')}</h2>
          <p>{t('portal.final.lead')}</p>
          <button type="button" className="btn btn-grand" onClick={() => play('final')}>
            <Icon name="swords" /> {t('portal.nav.playNow')}
          </button>
        </section>
      </main>

      <footer className="portal-footer">
        <LegalLinks onOpen={onOpenLegal} />
        <p>© {new Date().getFullYear()} {t('portal.footer.rights')} · v{__APP_VERSION__}</p>
      </footer>
    </div>
  )
}

function StartButton({ icon, title, note, mine, onClick, onWarm, t, grand }) {
  return (
    <button type="button" className={`btn ${grand ? 'btn-grand' : 'btn-primary'} portal-start-option ${mine ? 'is-mine' : ''}`} onClick={onClick}
      onPointerEnter={onWarm || undefined} onFocus={onWarm || undefined}>
      <Icon name={icon} />
      <span className="portal-start-text"><strong>{title}</strong><small>{mine ? `${note} · ${t('portal.hero.yours')}` : note}</small></span>
    </button>
  )
}

function StartLink({ icon, title, note, href, platform, mine, t }) {
  return (
    <a className={`btn btn-primary portal-start-option ${mine ? 'is-mine' : ''}`} href={href} rel="noopener"
      onClick={() => portalEvents.download(platform)}>
      <Icon name={icon} />
      <span className="portal-start-text"><strong>{title}</strong><small>{mine ? `${note} · ${t('portal.hero.yours')}` : note}</small></span>
    </a>
  )
}

function HeroesSection() {
  const { t, tr } = useLanguage()
  return (
    <section className="portal-section" aria-labelledby="heroes-title">
      <h2 id="heroes-title" className="carved">{t('portal.heroes.title')}</h2>
      <p className="portal-section-lead">{t('portal.heroes.lead')}</p>
      <div className="portal-grid three">
        {HERO_FACES.map(hero => (
          <article key={hero.id} className="portal-hero-card panel-flat">
            <Portrait who={hero.portrait} mood={hero.mood} className="portal-hero-portrait" />
            <h3>{hero.name}</h3>
            <p className="portal-hero-role">{t(`portal.heroes.roles.${hero.id}`)}</p>
            <p>{tr(hero.story)}</p>
            <blockquote>“{tr(hero.quote)}”</blockquote>
          </article>
        ))}
      </div>
    </section>
  )
}

/** Every platform, the visitor's first and marked, none hidden. */
function DownloadsSection({ system, onPlay }) {
  const { t } = useLanguage()
  const platforms = [
    { key: 'browser', icon: 'swords', mine: system === 'other' },
    { key: 'windows', icon: 'chest', href: DOWNLOAD_LINKS.windows, mine: system === 'windows' },
    { key: 'apk', icon: 'cards', href: DOWNLOAD_LINKS.apk, mine: system === 'android' },
    { key: 'play', icon: 'medal', href: DOWNLOAD_LINKS.play },
    { key: 'steam', icon: 'gate', href: COMMUNITY_LINKS.steam },
  ].sort((a, b) => Number(b.mine) - Number(a.mine))

  return (
    <section className="portal-section" id="downloads" aria-labelledby="downloads-title">
      <h2 id="downloads-title" className="carved">{t('portal.downloads.title')}</h2>
      <p className="portal-section-lead">{t('portal.downloads.lead')}</p>
      <div className="portal-grid downloads">
        {platforms.map(({ key, icon, href, mine }) => {
          const text = t(`portal.downloads.${key}`)
          const soon = key !== 'browser' && !href
          return (
            <article key={key} className={`portal-download panel-flat ${mine ? 'is-mine' : ''} ${soon ? 'is-soon' : ''}`}>
              {mine && <span className="portal-tag">{t('portal.downloads.yours')}</span>}
              <h3><Icon name={icon} />{text.name}</h3>
              <p>{text.text}</p>
              {key === 'apk' && <p className="portal-warning" role="note"><Icon name="ward" />{text.warning}</p>}
              {key === 'browser' ? (
                <button type="button" className="btn btn-primary" onClick={onPlay}>{text.action}</button>
              ) : soon ? (
                <span className="btn" aria-disabled="true">{t('portal.downloads.soon')}</span>
              ) : (
                <a className="btn btn-primary" href={href} rel="noopener" onClick={() => portalEvents.download(key)}>{text.action || text.name}</a>
              )}
            </article>
          )
        })}
      </div>
    </section>
  )
}

/** Every official network: the ones with a real link open it, the others say "coming soon". */
function CommunitySection() {
  const { t } = useLanguage()
  const networks = ['discord', 'instagram', 'youtube', 'tiktok', 'x', 'facebook', 'steam', 'support']
  return (
    <section className="portal-section" id="community" aria-labelledby="community-title">
      <h2 id="community-title" className="carved">{t('portal.community.title')}</h2>
      <p className="portal-section-lead">{t('portal.community.lead')}</p>
      <ul className="portal-networks">
        {networks.map(key => {
          const url = (COMMUNITY_LINKS[key] || '').trim()
          return (
            <li key={key}>
              {url ? (
                <a className="btn btn-small" href={url} target="_blank" rel="noopener noreferrer" onClick={() => portalEvents.social(key)}>{t(`community.${key}`)}</a>
              ) : (
                <span className="btn btn-small" aria-disabled="true">{t(`community.${key}`)} <small>· {t('portal.community.soon')}</small></span>
              )}
            </li>
          )
        })}
      </ul>
    </section>
  )
}
