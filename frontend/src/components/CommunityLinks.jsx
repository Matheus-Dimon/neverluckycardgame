import React from 'react'
import { useLanguage } from '../context/LanguageContext'
import { COMMUNITY_LINKS } from '../config/links'

/** The community links that were filled in (see config/links.js), or nothing. Out of matches only. */
export default function CommunityLinks({ className = '' }) {
  const { t } = useLanguage()
  const links = Object.entries(COMMUNITY_LINKS).filter(([, url]) => typeof url === 'string' && url.trim())
  if (links.length === 0) return null

  return (
    <nav className={`community-links ${className}`} aria-label={t('community.title')}>
      {links.map(([key, url]) => (
        <a key={key} href={url} target="_blank" rel="noopener noreferrer" className={key === 'support' ? 'support' : ''}>
          {t(`community.${key}`)}
        </a>
      ))}
    </nav>
  )
}
