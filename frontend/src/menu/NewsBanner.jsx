import React, { useEffect, useRef, useState } from 'react'
import AdBanner, { useBannerAllowed } from '../components/AdBanner'
import Icon from '../components/icons'
import { MENU_NEWS } from '../config/menuNews.js'
import { useLanguage } from '../context/LanguageContext'
import { Cracks } from './Slab.jsx'

/*
 * What is coming to the game, and its notices, under the heroes: one slide at a time, changed every few
 * seconds, by the arrows, the marks or a finger. It waits while somebody points at it, is on it with the
 * keyboard or looks at another tab, and never turns by itself with reduced motion. The menu's ad, for those
 * who may see one, is a slide of it instead of the notices: one place for both, and never in a match.
 */
const TURN_MS = 5000
const SWIPE = 42 // px

export default function NewsBanner() {
  const { t, language } = useLanguage()
  const ad = useBannerAllowed('menu')
  const slides = ad ? [...MENU_NEWS.filter(({ kind }) => kind !== 'notice'), { kind: 'ad', pt: {}, en: {} }] : MENU_NEWS
  const [at, setAt] = useState(0)
  const [held, setHeld] = useState(false)
  const finger = useRef(null)
  const now = at % slides.length
  const go = (step) => setAt((now + step + slides.length) % slides.length)
  const calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches

  useEffect(() => {
    if (held || calm) return undefined
    const timer = setInterval(() => { if (!document.hidden) setAt(n => (n + 1) % slides.length) }, TURN_MS)
    return () => clearInterval(timer)
  }, [held, calm, now, slides.length])

  return (
    <section
      className="menu-news" aria-roledescription={t('menu.news.carousel')} aria-label={t('menu.news.label')}
      onPointerEnter={event => { if (event.pointerType === 'mouse') setHeld(true) }} onPointerLeave={() => setHeld(false)}
      onFocus={event => { if (event.target.matches(':focus-visible')) setHeld(true) }} onBlur={() => setHeld(false)}
      onTouchStart={event => { finger.current = event.touches[0].clientX }}
      onTouchEnd={event => {
        const moved = event.changedTouches[0].clientX - (finger.current ?? event.changedTouches[0].clientX)
        finger.current = null
        if (Math.abs(moved) > SWIPE) go(moved < 0 ? 1 : -1)
      }}
    >
      <Cracks n={4} />
      {slides.map((slide, n) => {
        const { title, text } = slide[language === 'en' ? 'en' : 'pt']
        return (
          <article key={slide.kind + (title || '')} className={`menu-news-slide ${n === now ? 'is-shown' : ''}`} aria-hidden={n !== now} inert={n === now ? undefined : ''}>
            {slide.kind === 'ad' ? <AdBanner placement="menu" inline seen={n === now} /> : (
              <>
                <span className="slab-socket"><Icon name={slide.icon} /></span>
                <div>
                  <span className="menu-news-kind">{t(`menu.news.${slide.kind}`)}</span>
                  <h3>{title}</h3>
                  <p>{text}</p>
                </div>
              </>
            )}
          </article>
        )
      })}
      <button type="button" className="menu-news-arrow is-before" data-sfx="page" aria-label={t('menu.news.before')} onClick={() => go(-1)}><Icon name="back" /></button>
      <button type="button" className="menu-news-arrow is-next" data-sfx="page" aria-label={t('menu.news.next')} onClick={() => go(1)}><Icon name="next" /></button>
      <div className="menu-news-marks">
        {slides.map((slide, n) => (
          <button key={n} type="button" data-sfx="page" aria-label={t('menu.news.slide', { n: n + 1, of: slides.length })} aria-current={n === now} onClick={() => setAt(n)} />
        ))}
      </div>
    </section>
  )
}
