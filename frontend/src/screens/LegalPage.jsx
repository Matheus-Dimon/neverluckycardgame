import React, { useEffect } from 'react'
import { useLanguage } from '../context/LanguageContext'
import LanguageButton from '../components/LanguageButton'
import { LEGAL, LEGAL_UPDATED } from '../utils/legalTexts'

/** Terms of Use or Privacy Policy (kind: 'terms' | 'privacy'), in the language chosen. */
export default function LegalPage({ kind, onBack }) {
  const { t, language } = useLanguage()
  const sections = LEGAL[language][kind]
  const hasTodo = sections.some(section => section.body.some(p => p.startsWith('TODO')))

  useEffect(() => { window.scrollTo(0, 0) }, [kind])

  return (
    <div className="legal-page">
      <article className="legal-doc panel">
        <LanguageButton className="corner-top" />
        <h1>{t(`legal.${kind}`)}</h1>
        <p className="legal-updated">{t('legal.updated', { date: LEGAL_UPDATED })}</p>
        {hasTodo && <p className="legal-todo">{t('legal.draft')}</p>}
        {sections.map(section => (
          <section key={section.title}>
            <h2>{section.title}</h2>
            {section.body.map(paragraph => (
              <p key={paragraph} className={paragraph.startsWith('TODO') ? 'legal-todo' : undefined}>{paragraph}</p>
            ))}
          </section>
        ))}
        <button type="button" className="btn" data-sfx="back" onClick={onBack}>{t('legal.back')}</button>
      </article>
    </div>
  )
}
