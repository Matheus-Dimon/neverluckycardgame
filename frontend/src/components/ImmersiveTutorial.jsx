import React, { useState, useEffect, useRef, useCallback, useContext } from 'react'
import { GameContext } from '../context/GameContext.jsx'
import { analytics } from '../utils/analytics'
import { useLanguage } from '../context/LanguageContext'
import { CHAPTERS, SETUP_CHAPTER } from '../utils/tutorialChapters.js'
import { heroOf } from '../utils/constants.js'
import { TALENT_POINTS, spent } from '../utils/talents.js'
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
/** The lessons, over the training fight and then over the setup screens. onLeave: out of the tutorial. */
export default function ImmersiveTutorial({ onLeave }) {
  const { state, dispatch } = useContext(GameContext)
  const { t, tr, language } = useLanguage()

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

  const cardRef = useRef(null)

  /* ── from the fight to the setup screens ── */
  const startSetup = useCallback(() => {
    dispatch({ type: 'START_TUTORIAL_SETUP' })
    setChapterIdx(SETUP_CHAPTER)
    setStepIdx(0)
    setPhase('intro')
  }, [dispatch])

  /* ── advance to the next step/chapter ── */
  const advance = useCallback(() => {
    const { chapterIdx: ci, stepIdx: si } = posRef.current
    const ch = CHAPTERS[ci]
    if (si + 1 < ch.steps.length) {
      setStepIdx(si + 1)
      setPhase('step')
    } else if (ci + 1 === SETUP_CHAPTER) {
      startSetup()
    } else if (ci + 1 < CHAPTERS.length) {
      setChapterIdx(ci + 1)
      setStepIdx(0)
      setPhase('intro')
    } else {
      setPhase('done')
      analytics.track('tutorial_completed')
    }
  }, [startSetup]) // posRef handles staleness

  /* ── capture the baseline state when a 'do' step begins ──
     Runs only on step entry (not on every state change) so the first action
     the player performs is compared against the pre-action snapshot. */
  useEffect(() => {
    if (phase === 'step' && step?.type === 'do') {
      prevStateRef.current = state
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [phase, chapterIdx, stepIdx])

  /* ── detect action completion on 'do' steps ──
     The player MUST perform the action for the step to advance (no skipping). */
  useEffect(() => {
    if (posRef.current.phase !== 'step') return
    const currentStep = CHAPTERS[posRef.current.chapterIdx]?.steps[posRef.current.stepIdx]
    if (!currentStep || currentStep.type !== 'do') return
    // The setup steps say themselves when they are done, also if they already were on arriving
    if (currentStep.done) {
      if (state.tutorialSetup && currentStep.done(state, prevStateRef.current || state)) advance()
      return
    }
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
  }, [state, phase, chapterIdx, stepIdx, advance])

  /* ── highlight DOM elements for current step ── */
  useEffect(() => {
    if (phase !== 'step' || !step?.highlights?.length) return
    const mark = () => step.highlights.forEach(sel => {
      document.querySelectorAll(sel).forEach(el => el.classList.add('tutorial-highlight'))
    })
    mark()
    const later = setTimeout(mark, 700) // a screen that is still fading in
    return () => {
      clearTimeout(later)
      document.querySelectorAll('.tutorial-highlight').forEach(el => el.classList.remove('tutorial-highlight'))
    }
    // state: what it changes on the screen loses the mark
  }, [phase, step, state])

  /* ── on the setup screens: whether their last button works, and room for the banner ── */
  const inSetup = !!state.tutorialSetup
  const confirms = phase === 'step' && !!step?.confirms
  useEffect(() => {
    if (inSetup) dispatch({ type: 'TUTORIAL_NOTE', payload: { confirm: confirms } })
  }, [inSetup, confirms, dispatch])

  useEffect(() => {
    if (!inSetup) return
    document.body.classList.add('tutorial-setup')
    return () => document.body.classList.remove('tutorial-setup')
  }, [inSetup])
  useEffect(() => {
    const card = phase === 'step' && step?.type === 'do' ? cardRef.current : null
    if (!inSetup || !card) return
    const fit = new ResizeObserver(() => document.body.style.setProperty('--tutorial-banner', `${card.offsetHeight + 14}px`))
    fit.observe(card)
    return () => {
      fit.disconnect()
      document.body.style.removeProperty('--tutorial-banner')
    }
  }, [inSetup, phase, step])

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
            <>
              <div><button className="link-button" onClick={startSetup}>{t('tutorial.toSetup')}</button></div>
              <div><button className="link-button" onClick={onLeave}>{t('tutorial.skip')}</button></div>
            </>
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
          <ul className="tutorial-checklist panel-flat">
            <li className="is-done"><Icon name="helm" /><span>{tr(heroOf(state.selectedHero)?.name)}</span><b>{t('talents.summary', { spent: spent(state.selectedHero, state.tutorialSetup?.build || {}), total: TALENT_POINTS })}</b></li>
            <li className="is-done"><Icon name="candle" /><span>{t('presets.passives')}</span><b>{state.selectedPassiveSkills.length}</b></li>
            <li className="is-done"><Icon name="cards" /><span>{t('presets.deck')}</span><b>{state.selectedDeckCards.length}</b></li>
            <li className="is-done"><Icon name="flame" /><span>{t('presets.powers')}</span><b>{state.selectedHeroPowers.length}</b></li>
          </ul>
          <p>{t('tutorial.howToPlay', { duel: t('menu.duel'), create: t('presets.newLoadout') })}</p>
          <button className="btn btn-primary" onClick={onLeave}><Icon name="swords" /> {t('tutorial.toMenu')}</button>
        </div>
      </div>
    )
  }

  // 'read' steps cover the board; 'do' steps are a banner that leaves it clickable, since
  // performing the action is what advances them
  const isDo = step.type === 'do'

  return (
    <>
      <button className="btn btn-small tutorial-exit" data-sfx="back" onClick={onLeave} title={t('tutorial.leaveTitle')}>
        <Icon name="close" /> {t('tutorial.leave')}
      </button>

      <div className={`tutorial-overlay ${isDo ? 'is-practice' : ''}`}>
        <div className="tutorial-card panel" ref={cardRef}>
          <div className="tutorial-head">
            <b><Icon name={chapter.icon} /> {chapter.title[language]}</b>
            <span>{t('tutorial.step', { step: doneSteps + 1, total: TOTAL_STEPS })}</span>
          </div>
          <h2>{step.title[language]}</h2>
          <p>{step.text[language]}</p>
          {isDo && (
            <>
              <div className="tutorial-hint panel-flat"><Icon name="hand" /> {step.hint[language]}</div>
              {step.checklist && (
                <ul className="tutorial-checklist">
                  {step.checklist(state).map(({ label, now, need }) => (
                    <li key={label.en} className={now >= need ? 'is-done' : ''}>
                      <Icon name={now >= need ? 'check' : 'hourglass'} /><span>{label[language]}</span><b>{now}/{need}</b>
                    </li>
                  ))}
                </ul>
              )}
              {step.helper && (
                <button type="button" className="btn btn-small" data-sfx="select" onClick={() => dispatch(step.helper.action(state))}>
                  <Icon name="star" /> {step.helper.label[language]}
                </button>
              )}
              {!step.checklist && <span className="tutorial-waiting">{t('tutorial.waiting')}</span>}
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
