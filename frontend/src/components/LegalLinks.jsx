import React from 'react'
import { useLanguage } from '../context/LanguageContext'

/** How to play, Terms and Privacy, as real addresses (/about, /terms, /privacy) that also open from outside the game. */
export default function LegalLinks({ onOpen, className = '' }) {
  const { t } = useLanguage()
  const open = (kind) => (event) => {
    if (!onOpen) return
    event.preventDefault()
    onOpen(kind)
  }
  return (
    <p className={`legal-links ${className}`}>
      <a href="/about" onClick={open('about')}>{t('legal.about')}</a>
      <span aria-hidden="true"> · </span>
      <a href="/terms" onClick={open('terms')}>{t('legal.terms')}</a>
      <span aria-hidden="true"> · </span>
      <a href="/privacy" onClick={open('privacy')}>{t('legal.privacy')}</a>
    </p>
  )
}
