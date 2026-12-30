import React, { useRef, useState } from 'react'
import { useLanguage } from '../context/LanguageContext'
import { EffectIcon } from './icons.jsx'

/**
 * The effect filter of the deck builder. Folded by default, since there are many effects and on a phone
 * they would push the cards off the screen; choosing one folds it again.
 */
export default function DeckEffectFilter({ choices, value, onChange, children }) {
  const { t } = useLanguage()
  const [open, setOpen] = useState(false)
  const toggle = useRef(null)
  const chosen = choices.find(c => c.id === value)
  const close = () => {
    setOpen(false)
    toggle.current.focus()
  }
  const pick = (id) => {
    onChange(id)
    close()
  }
  const chip = (id, content) => (
    <button key={id} type="button" aria-pressed={value === id} data-sfx="select"
      className={`btn btn-small ${value === id ? 'is-on' : ''}`} onClick={() => pick(id)}>
      {content}
    </button>
  )

  return (
    <div className="deck-effect-filter" onKeyDown={e => { if (e.key === 'Escape' && open) close() }}>
      <div className="deck-effect-bar">
        <button ref={toggle} type="button" className={`btn btn-small ${chosen ? 'is-on' : ''}`} data-sfx="select"
          aria-expanded={open} aria-controls="deck-effect-list" onClick={() => setOpen(o => !o)}>
          {chosen && <EffectIcon effect={chosen.icon} />}
          {t('setup.deckEffectLabel')}: {chosen ? t(`setup.effectNames.${chosen.id}`) : t('setup.deckEffectAll')}
          <span aria-hidden="true">{open ? '▴' : '▾'}</span>
        </button>
        {children}
      </div>
      {open && (
        <div id="deck-effect-list" className="deck-effect-list panel-flat" role="group" aria-label={t('setup.deckEffectLabel')}>
          {chip('ALL', t('setup.deckEffectAll'))}
          {choices.map(c => chip(c.id, <><EffectIcon effect={c.icon} />{t(`setup.effectNames.${c.id}`)}<small>{c.count}</small></>))}
        </div>
      )}
    </div>
  )
}
