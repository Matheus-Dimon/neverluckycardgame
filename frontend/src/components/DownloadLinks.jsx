import React from 'react'
import { useLanguage } from '../context/LanguageContext'
import { DOWNLOAD_LINKS } from '../config/links'
import { isInstalled } from '../native/platform'

/** Where to download the game, for who is on the site and on a system it runs on. */
export default function DownloadLinks() {
  const { t } = useLanguage()
  if (isInstalled()) return null
  const agent = navigator.userAgent
  const links = [
    /Windows NT/.test(agent) && ['windows', DOWNLOAD_LINKS.windows],
    /Android/.test(agent) && ['play', DOWNLOAD_LINKS.play],
  ].filter(link => link && link[1])
  if (links.length === 0) return null

  return (
    <nav className="community-links" aria-label={t('download.title')}>
      {links.map(([key, url]) => <a key={key} href={url} rel="noopener">{t(`download.${key}`)}</a>)}
    </nav>
  )
}
