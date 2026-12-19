import React, { useContext, useEffect, useState } from 'react'
import { CHOSEN_POWERS } from '../utils/constants.js'
import { AnimatePresence, motion } from 'framer-motion'
import { GameContext } from '../context/GameContext'
import { useLanguage } from '../context/LanguageContext'
import Icon from '../components/icons'
import RivalCard from '../components/RivalCard'
import { PixelIcon, Portrait, sceneImage } from '../components/PixelArt'
import { sfx } from '../utils/sfx'
import { loadStory, localStory } from '../utils/progress'
import { CHAPTERS, chapterRival } from '../utils/story'
import { storyIn } from '../utils/storyScenes'
import '../styles/presets.css'
import '../styles/challenge.css'
import '../styles/story.css'

/** A conversation (part: 'intro', 'after' or 'lost'), one line at a time: John on the left, whoever talks to him on the right. */
function Scene({ chapter, part, onEnd }) {
  const { t, language } = useLanguage()
  const [index, setIndex] = useState(0)
  const { cast, scenes } = storyIn(language)
  const { title, place, [part]: lines } = scenes[chapter - 1]
  const [who, text, mood] = lines[index]

  const next = () => {
    sfx.play('page')
    if (index + 1 < lines.length) setIndex(index + 1)
    else onEnd()
  }

  useEffect(() => {
    const onKey = (event) => {
      if (![' ', 'Enter', 'ArrowRight'].includes(event.key) || event.target.closest('button')) return
      event.preventDefault()
      next()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  })

  // Each side keeps the last one who spoke there, with the face of that line
  const told = lines.slice(0, index + 1).reverse()
  const isOther = ([speaker]) => speaker && speaker !== 'john'
  const john = told.find(([speaker]) => speaker === 'john')
  const other = told.find(isOther) || lines.find(isOther)

  return (
    <div className="scene" style={{ '--tint': place.tint, '--place': `url("${sceneImage(place.art)}")` }} onClick={next}>
      <header className="scene-header">
        <p><strong>{t('story.chapter', { chapter })}: {title}</strong><br />{place.name}</p>
        <button type="button" className="btn btn-small" onClick={(event) => { event.stopPropagation(); onEnd() }}>
          {t('story.skip')}
        </button>
      </header>

      <div className="scene-stage">
        <Portrait who="john" mood={john?.[2]} className={who === 'john' ? 'talking' : ''} />
        {other && (
          <AnimatePresence mode="wait">
            <motion.div
              key={other[0]}
              className="scene-other"
              initial={{ opacity: 0, x: 50 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: 50 }}
              transition={{ duration: 0.16 }}
            >
              <Portrait who={other[0]} mood={other[2]} className={who === other[0] ? 'talking' : ''} />
            </motion.div>
          </AnimatePresence>
        )}
      </div>

      <div className={`scene-speech ${who ? '' : 'is-narrator'}`} aria-live="polite">
        {who && <strong className="scene-name">{cast[who]}</strong>}
        <motion.p key={index} initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.2 }}>
          {text}
        </motion.p>
        <span className="scene-next">{index + 1}/{lines.length} · {t('story.tap')} <Icon name="next" /></span>
      </div>
    </div>
  )
}

/**
 * The Story mode: the chapters, what is told in each one and who John faces.
 *
 * scene: { level, part }; level is the chapter and part is 'intro', 'rival' (about to face it),
 * 'after' (won), 'lost' or 'end' (won the last one). Without a scene, the list of chapters.
 */
export default function StoryPage() {
  const { state, dispatch } = useContext(GameContext)
  const { t, language } = useLanguage()
  const { scenes } = storyIn(language)
  const [finished, setFinished] = useState(localStory)
  const [scene, setScene] = useState(state.storyScene)
  const hasLoadout = state.selectedHeroPowers.length === CHOSEN_POWERS

  useEffect(() => {
    let current = true
    loadStory().then(
      chapters => { if (current) setFinished(chapters) },
      error => console.error('Story progress not loaded:', error)
    )
    return () => { current = false }
  }, [])

  if (scene && ['intro', 'after', 'lost'].includes(scene.part)) {
    const { level, part } = scene
    const onEnd = () => {
      if (part !== 'after') setScene({ level, part: 'rival' })
      else setScene(level === CHAPTERS ? { level, part: 'end' } : null)
    }
    return <Scene key={`${level}-${part}`} chapter={level} part={part} onEnd={onEnd} />
  }

  if (scene?.part === 'end') {
    return (
      <div className="presets-page story-end">
        <PixelIcon art="taca" className="story-cup" />
        <div className="story-family">
          <Portrait who="james" mood="happy" />
          <Portrait who="john" mood="happy" />
          <Portrait who="bia" mood="happy" />
        </div>
        <h2>{t('story.champion')}</h2>
        <p>{t('story.moral')}</p>
        <button className="btn btn-primary" onClick={() => setScene(null)}>{t('story.chapters')}</button>
      </div>
    )
  }

  if (scene?.part === 'rival') {
    const { level } = scene
    const start = (newLoadout) => dispatch({ type: 'START_CHALLENGE', payload: { level, story: true, newLoadout } })
    return (
      <div className="presets-page challenge-page">
        <div className="setup-header">
          <h2>{scenes[level - 1].title}</h2>
          <p className="setup-subtitle">{t('story.luckWarning')}</p>
        </div>
        <RivalCard
          rival={chapterRival(level)}
          badge={t('story.chapter', { chapter: level })}
        />
        <div className="setup-footer">
          <button className="btn" data-sfx="back" aria-label={t('story.chapters')} onClick={() => setScene(null)}>
            <Icon name="back" /><span className="back-label">{t('story.chapters')}</span>
          </button>
          {hasLoadout && <button className="btn" onClick={() => start(true)}>{t('challenge.changeDeck')}</button>}
          <button className="btn btn-primary" onClick={() => start(false)}><Icon name="swords" /> {t('challenge.face')}</button>
        </div>
      </div>
    )
  }

  return (
    <div className="presets-page story-page">
      <div className="setup-header">
        <h2><Icon name="book" />{t('story.title')}</h2>
        <p className="setup-subtitle">{t('story.subtitle')}</p>
      </div>

      <ol className="chapters">
        {scenes.map(({ title, summary, place }, i) => {
          const chapter = i + 1
          const locked = chapter > finished + 1
          const status = chapter <= finished ? 'done' : locked ? 'locked' : 'current'
          return (
            <li key={chapter}>
              <button
                type="button"
                className={`chapter ${status}`}
                style={{ '--tint': place.tint, '--place': `url("${sceneImage(place.art)}")` }}
                data-sfx="page"
                disabled={locked}
                onClick={() => setScene({ level: chapter, part: 'intro' })}
              >
                <Portrait who={chapterRival(chapter).portrait} mood={status === 'done' ? 'surprised' : 'smug'} face />
                <span className="chapter-text">
                  <small>{t('story.chapter', { chapter })}</small>
                  <strong>{locked ? '???' : title}</strong>
                  <span>{locked ? t('story.locked') : summary}</span>
                </span>
                <span className="chapter-status"><Icon name={{ done: 'check', current: 'next', locked: 'lock' }[status]} /></span>
              </button>
            </li>
          )
        })}
      </ol>

      <div className="presets-back">
        <button className="btn" data-sfx="back" onClick={() => dispatch({ type: 'GO_TO_START_MENU' })}><Icon name="back" /> {t('turn.back')}</button>
      </div>
    </div>
  )
}
