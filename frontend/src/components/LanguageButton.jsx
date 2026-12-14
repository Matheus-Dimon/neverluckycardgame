import React from 'react'
import { useLanguage } from '../context/LanguageContext'

/** Changes the language of the game. Each language is called by its own name. */
export default function LanguageButton({ className = '' }) {
  const { language, switchLanguage } = useLanguage()
  const [next, name] = language === 'pt' ? ['en', 'English'] : ['pt', 'Português']

  return (
    <button type="button" lang={next} className={`btn btn-small ${className}`} onClick={() => switchLanguage(next)}>
      {name}
    </button>
  )
}
