import React, { useEffect, useRef } from 'react'
import { useLanguage } from '../context/LanguageContext'
import Icon from './icons'

const CLASS_ICON = { 'Clérigo': 'chalice', Arqueiro: 'bow' }

export default function GameLog({ log = [], maxEntries = 20, onClose }) {
  const { t } = useLanguage()
  const logEndRef = useRef(null)

  const scrollToBottom = () => {
    logEndRef.current?.scrollIntoView({ behavior: "smooth" })
  }

  useEffect(() => {
    scrollToBottom()
  }, [log])

  const describe = (entry) => {
    const { type, player, card, damage, mana, turn, target, effect } = entry
    const mine = player === 'player1'

    switch (type) {
      case 'card_played':
        return [CLASS_ICON[card?.type?.name] || 'sword', `${mine ? 'You' : 'Opponent'} played ${card?.name || 'a card'} (${card?.mana || 0} mana)`]
      case 'attack':
        return ['swords', `${card?.name || 'Unit'} attacked ${target?.name || 'target'} for ${damage} damage`]
      case 'heal':
        return ['cross', `${card?.name || 'Unit'} healed ${target?.name || 'target'} for ${damage} HP`]
      case 'hero_power':
        return ['flame', `${mine ? 'You' : 'Opponent'} used hero power: ${effect || 'special ability'}`]
      case 'turn_start':
        return ['hourglass', `Turn ${turn} - ${mine ? 'Your' : "Opponent's"} turn`]
      case 'mana_gain':
        return ['mana', `Gained ${mana} mana (total: ${mana})`]
      case 'card_draw':
        return ['cards', 'Drew a card']
      case 'death':
        return ['skull', `${card?.name || 'Unit'} died`]
      case 'battlecry':
        return ['horn', `${card?.name || 'Card'} battlecry: ${effect || 'special effect'}`]
      default:
        return ['quill', entry.text || 'Unknown action']
    }
  }

  const recentLog = log.slice(-maxEntries)

  return (
    <div className="game-log-panel side-panel panel">
      <h3>{t('gamelog.title')}</h3>
      <button type="button" className="btn btn-tool panel-close" data-sfx="back" onClick={onClose} aria-label={t('gameUI.close')}>
        <Icon name="close" />
      </button>

      <div className="game-log-entries">
        {recentLog.length === 0 && <p className="empty">{t('gamelog.empty') || 'No actions yet...'}</p>}
        {recentLog.map((entry, index) => {
          const [icon, text] = typeof entry === 'string' ? ['quill', entry] : describe(entry)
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
          {recentLog.length} {t('gamelog.entries') || 'entries'}
          {log.length > maxEntries && ` (${log.length - maxEntries} hidden)`}
        </footer>
      )}
    </div>
  )
}
