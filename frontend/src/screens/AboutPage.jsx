import React, { useEffect } from 'react'
import { useLanguage } from '../context/LanguageContext'
import CommunityLinks from '../components/CommunityLinks'
import LanguageButton from '../components/LanguageButton'
import { ABOUT } from '../utils/aboutTexts'

/** How to play, open to anyone with the address (/about), account or not. */
export default function AboutPage({ onBack }) {
  const { t, language } = useLanguage()
  const { title, intro, sections } = ABOUT[language]

  useEffect(() => { window.scrollTo(0, 0) }, [])

  return (
    <div className="legal-page">
      <article className="legal-doc panel">
        <LanguageButton className="corner-top" />
        <h1>{title}</h1>
        <p>{intro}</p>
        {sections.map(section => (
          <section key={section.title}>
            <h2>{section.title}</h2>
            {section.body.map(paragraph => <p key={paragraph}>{paragraph}</p>)}
          </section>
        ))}
        <button type="button" className="btn" data-sfx="back" onClick={onBack}>{t('legal.back')}</button>
        <CommunityLinks />
      </article>
    </div>
  )
}
