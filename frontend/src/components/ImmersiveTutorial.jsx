import React, { useState, useEffect, useRef, useCallback, useContext } from 'react'
import { GameContext } from '../context/GameContext.jsx'
import { analytics } from '../utils/analytics'
import { useLanguage } from '../context/LanguageContext'
import { CHAPTERS } from '../utils/tutorialChapters.js'
import Icon from './icons.jsx'

const TOTAL_STEPS = CHAPTERS.reduce((n, c) => n + c.steps.length, 0)

/* ── helpers ── */
function fieldSize(player) {
  if (!player?.field) return 0
  return (player.field.melee?.length || 0) + (player.field.ranged?.length || 0) + (player.field.support?.length || 0)
}
function graveyardTotal(state) {
  return (state.player1?.graveyard?.length || 0) + (state.player2?.graveyard?.length || 0)
}

/* ═══════════════════════════════════════════════════════════
   Component
═══════════════════════════════════════════════════════════ */
export default function ImmersiveTutorial({ isOpen, onClose, onFinishTutorial }) {
  const { state } = useContext(GameContext)
  const { t, language } = useLanguage()

  const [phase, setPhase]           = useState('intro') // 'intro' | 'step' | 'done'
  const [chapterIdx, setChapterIdx] = useState(0)
  const [stepIdx, setStepIdx]       = useState(0)

  const prevStateRef = useRef(null)
  const posRef       = useRef({ chapterIdx: 0, stepIdx: 0, phase: 'intro' })

  // Keep posRef in sync
  useEffect(() => {
    posRef.current = { chapterIdx, stepIdx, phase }
  }, [chapterIdx, stepIdx, phase])

  const chapter = CHAPTERS[chapterIdx]
  const step    = chapter?.steps[stepIdx]

  const doneSteps = CHAPTERS.slice(0, chapterIdx).reduce((n, c) => n + c.steps.length, 0) + stepIdx
  const progress  = Math.round((doneSteps / TOTAL_STEPS) * 100)

  /* ── exit the whole tutorial back to the menu ── */
  const exitTutorial = useCallback(() => {
    if (onFinishTutorial) onFinishTutorial()
    else if (onClose) onClose()
  }, [onFinishTutorial, onClose])

  /* ── advance to the next step/chapter ── */
  const advance = useCallback(() => {
    const { chapterIdx: ci, stepIdx: si } = posRef.current
    const ch = CHAPTERS[ci]
    if (si + 1 < ch.steps.length) {
      setStepIdx(si + 1)
      setPhase('step')
    } else if (ci + 1 < CHAPTERS.length) {
      setChapterIdx(ci + 1)
      setStepIdx(0)
      setPhase('intro')
    } else {
      setPhase('done')
      analytics.track('tutorial_completed')
    }
  }, []) // posRef handles staleness

  /* ── capture the baseline state when a 'do' step begins ──
     Runs only on step entry (not on every state change) so the first action
     the player performs is compared against the pre-action snapshot. */
  useEffect(() => {
    if (isOpen && phase === 'step' && step?.type === 'do') {
      prevStateRef.current = state
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isOpen, phase, chapterIdx, stepIdx])

  /* ── detect action completion on 'do' steps ──
     The player MUST perform the action for the step to advance (no skipping). */
  useEffect(() => {
    if (!isOpen || posRef.current.phase !== 'step') return
    const currentStep = CHAPTERS[posRef.current.chapterIdx]?.steps[posRef.current.stepIdx]
    if (!currentStep || currentStep.type !== 'do') return
    if (!prevStateRef.current) { prevStateRef.current = state; return }

    const prev = prevStateRef.current
    const curr = state
    let done = false

    // Sum of all enemy unit defense — drops whenever any enemy takes damage.
    const enemyDef = p => [...(p.player2?.field?.melee || []), ...(p.player2?.field?.ranged || [])]
      .reduce((s, c) => s + (c.defense || 0), 0)

    switch (currentStep.watchFor) {
      case 'PLAY_CARD':
        done = fieldSize(curr.player1) > fieldSize(prev.player1)
        break
      case 'APPLY_ATTACK_DAMAGE':
        // Fire whether the player hit the hero, killed a unit, or just damaged one.
        done = curr.player2?.hp < prev.player2?.hp
          || graveyardTotal(curr) > graveyardTotal(prev)
          || enemyDef(curr) < enemyDef(prev)
        break
      case 'USE_HERO_POWER': {
        const manaDown   = curr.player1?.mana < prev.player1?.mana
        const noNewCard  = fieldSize(curr.player1) === fieldSize(prev.player1)
        done = manaDown && noNewCard
        break
      }
      case 'END_TURN':
        done = (curr.turnCount || 0) > (prev.turnCount || 0)
        break
    }

    prevStateRef.current = curr
    if (done) advance()
  }, [state, isOpen, advance])

  /* ── highlight DOM elements for current step ── */
  useEffect(() => {
    if (!isOpen || phase !== 'step') return
    document.querySelectorAll('.tutorial-highlight').forEach(el => el.classList.remove('tutorial-highlight'))
    step?.highlights?.forEach(sel => {
      try { document.querySelectorAll(sel).forEach(el => el.classList.add('tutorial-highlight')) } catch {}
    })
    return () => {
      document.querySelectorAll('.tutorial-highlight').forEach(el => el.classList.remove('tutorial-highlight'))
    }
  }, [isOpen, phase, chapterIdx, stepIdx, step])

  /* ── reset when tutorial opens ── */
  useEffect(() => {
    if (!isOpen) {
      document.querySelectorAll('.tutorial-highlight').forEach(el => el.classList.remove('tutorial-highlight'))
      return
    }
    setPhase('intro')
    setChapterIdx(0)
    setStepIdx(0)
    prevStateRef.current = null
  }, [isOpen])

  if (!isOpen) return null

  if (phase === 'intro') {
    return (
      <div className="tutorial-overlay">
        <div className="tutorial-card is-cover panel">
          <div className="tutorial-head"><b>{t('tutorial.chapter', { chapter: chapterIdx + 1, total: CHAPTERS.length })}</b></div>
          <Icon name={chapter.icon} className="tutorial-sigil" />
          <h2>{chapter.title[language]}</h2>
          <div className="bar"><i style={{ width: `${progress}%` }} /></div>
          <p>{t('tutorial.lessons', { count: chapter.steps.length, progress })}</p>
          <button className="btn btn-primary" onClick={() => setPhase('step')}>{t('tutorial.startChapter')}</button>
          {chapterIdx === 0 && (
            <div><button className="link-button" onClick={exitTutorial}>{t('tutorial.skip')}</button></div>
          )}
        </div>
      </div>
    )
  }

  if (phase === 'done') {
    return (
      <div className="tutorial-overlay">
        <div className="tutorial-card is-cover panel">
          <Icon name="chalice" className="tutorial-sigil" />
          <h2>{t('tutorial.done')}</h2>
          <p>{t('tutorial.doneDetails')}</p>
          <p><strong>NeverLucky</strong>: {t('tutorial.doneMotto')}</p>
          <button className="btn btn-primary" onClick={exitTutorial}><Icon name="swords" /> {t('tutorial.toMenu')}</button>
        </div>
      </div>
    )
  }

  // 'read' steps cover the board; 'do' steps are a banner that leaves it clickable, since
  // performing the action is what advances them
  const isDo = step.type === 'do'

  return (
    <>
      <button className="btn btn-small tutorial-exit" data-sfx="back" onClick={exitTutorial} title={t('tutorial.leaveTitle')}>
        <Icon name="close" /> {t('tutorial.leave')}
      </button>

      <div className={`tutorial-overlay ${isDo ? 'is-practice' : ''}`}>
        <div className="tutorial-card panel">
          <div className="tutorial-head">
            <b><Icon name={chapter.icon} /> {chapter.title[language]}</b>
            <span>{t('tutorial.step', { step: doneSteps + 1, total: TOTAL_STEPS })}</span>
          </div>
          <h2>{step.title[language]}</h2>
          <p>{step.text[language]}</p>
          {isDo && (
            <>
              <div className="tutorial-hint panel-flat"><Icon name="hand" /> {step.hint[language]}</div>
              <span className="tutorial-waiting">{t('tutorial.waiting')}</span>
            </>
          )}
          <div className="bar"><i style={{ width: `${progress}%` }} /></div>
          {!isDo && (
            <button className="btn btn-primary btn-wide" data-sfx="page" onClick={advance}>{t('tutorial.next')} <Icon name="next" /></button>
          )}
        </div>
      </div>
    </>
  )
}
