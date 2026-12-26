import React, { useEffect, useRef } from 'react'
import { useLanguage } from '../context/LanguageContext'
import Icon from './icons'
import useDraggable from '../hooks/useDraggable.js'

const CLASS_ICON = { 'Clérigo': 'chalice', Arqueiro: 'bow' }
const ENTRY_ICON = { card_played: 'sword', attack: 'swords', heal: 'cross', hero_power: 'flame', turn_start: 'hourglass' }

export default function GameLog({ log = [], maxEntries = 20, onClose }) {
  const { t, tr } = useLanguage()
  const logEndRef = useRef(null)
  const place = useDraggable('gameLog') // dragged by its title anywhere on the screen

  const scrollToBottom = () => {
    logEndRef.current?.scrollIntoView({ behavior: "smooth" })
  }

  useEffect(() => {
    scrollToBottom()
  }, [log])

  const describe = (entry) => {
    const { type, player, card, target, turn, damage, effect } = entry
    const who = t(player === 'player1' ? 'gamelog.you' : 'gamelog.opponent')
    const nameOf = (unit) => unit?.hero
      ? t(unit.hero === 'player1' ? 'gamelog.myHero' : 'gamelog.enemyHero')
      : tr(unit?.name) || t('gamelog.unit')

    const text = {
      card_played: () => t('gamelog.card_played', { who, card: nameOf(card), mana: card?.mana || 0 }),
      attack: () => t('gamelog.attack', { card: nameOf(card), target: nameOf(target), damage }),
      heal: () => t('gamelog.heal', { card: nameOf(card), target: nameOf(target), damage }),
      hero_power: () => t('gamelog.hero_power', { who, effect: tr(effect) }),
      turn_start: () => t(player === 'player1' ? 'gamelog.my_turn' : 'gamelog.their_turn', { turn }),
    }[type]
    return [type === 'card_played' && CLASS_ICON[card?.type?.name] || ENTRY_ICON[type] || 'quill', text?.()]
  }

  const recentLog = log.slice(-maxEntries)

  return (
    <div ref={place.ref} style={place.style} className="game-log-panel side-panel panel">
      <h3 className="drag-handle" title={t('gameUI.dragNote')} {...place.handle}>{t('gamelog.title')}</h3>
      <button type="button" className="btn btn-tool panel-close" data-sfx="back" onClick={onClose} aria-label={t('gameUI.close')}>
        <Icon name="close" />
      </button>

      <div className="game-log-entries">
        {recentLog.length === 0 && <p className="empty">{t('gamelog.empty')}</p>}
        {recentLog.map((entry, index) => {
          const [icon, text] = describe(entry)
          return (
            <div key={index} className={`record log-entry ${{ player1: 'mine', player2: 'theirs' }[entry.player] || ''}`}>
              <Icon name={icon} />
              <div>{text}{entry.timestamp && <time>{entry.timestamp}</time>}</div>
            </div>
          )
        })}
        <div ref={logEndRef} />
      </div>

      {recentLog.length > 0 && (
        <footer>
          {recentLog.length} {t('gamelog.entries')}
          {log.length > maxEntries && ` ${t('gamelog.hidden', { count: log.length - maxEntries })}`}
        </footer>
      )}
    </div>
  )
}
