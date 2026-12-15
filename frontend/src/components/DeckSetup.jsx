import React, { useContext, useState } from 'react'
import { CARD_OPTIONS, DECK_MAX, DECK_MIN, UNIT_TYPES } from '../utils/constants.js'
import { GameContext } from '../context/GameContext'
import { useLanguage } from '../context/LanguageContext'
import { gameAPI } from '../utils/api.js'
import { showClassArt } from '../utils/helpers.js'
import useSetupStep from '../hooks/useSetupStep.js'
import Icon, { EffectIcon, UnitSigil } from './icons.jsx'
import SetupFooter from './SetupFooter.jsx'
import SetupHeader from './SetupHeader.jsx'
import Tile from './Tile.jsx'

function CardStats({ card }) {
  return (
    <>
      <span className="mana-cost"><Icon name="mana" />{card.mana}</span>
      {card.healValue
        ? <span className="healing"><Icon name="cross" />{card.healValue}</span>
        : <span className="attack"><Icon name="sword" />{card.attack || 0}</span>}
      <span className="defense"><Icon name="shield" />{card.defense}</span>
    </>
  )
}

// The tabs above the cards: all of them, or one class at a time
const TABS = ['ALL', 'WARRIOR', 'ARCHER', 'CLERIC']

export default function DeckSetup() {
  const { state, dispatch } = useContext(GameContext)
  const { t, tr } = useLanguage()
  const pool = CARD_OPTIONS.P1
  const [tab, setTab] = useState('ALL')
  const shown = tab === 'ALL' ? pool : pool.filter(c => c.type === UNIT_TYPES[tab])
  const selected = state.selectedDeckCards || []
  const step = useSetupStep('Deck')
  const locked = step.confirmed || step.sending
  const maxAllowed = 3 // Max 3 copies per card
  const ready = selected.length >= DECK_MIN && selected.length <= DECK_MAX

  const handleCardClick = (cardId, selectedCards) => {
    const count = selectedCards.filter(x => x === cardId).length
    let newSelected
    if (count < 3) {
      newSelected = [...selectedCards, cardId] // Add one copy
    } else if (count === 3) {
      newSelected = selectedCards.filter(x => x !== cardId) // Remove all copies
    } else {
      newSelected = selectedCards // Fallback, should not happen
    }
    return newSelected
  }

  const handleNext = () => {
    if (step.online) {
      step.confirm(
        () => gameAPI.selectDeck(state.gameId, selected),
        t('setup.deckError')
      )
    } else {
      dispatch({ type: 'GO_TO_HERO_POWER_OPTIONS' })
    }
  }

  const handleSelectedCardClick = (cardId) => {
    if (locked) return
    const newSelected = selected.filter(id => id !== cardId)
    dispatch({ type: 'SET_SELECTED_DECK_CARDS', payload: newSelected })
  }

  return (
    <div className="deck-setup">
      <SetupHeader icon="cards" texts="setup.deck" count={selected.length} complete={ready} step={step} />

      {ready && <div className="deck-done carved">{t('setup.deckDone')}</div>}

      <div className="deck-setup-container">
        <div className="deck-selection-area">
          <div className="deck-tabs" role="tablist">
            {TABS.map(name => (
              <button key={name} type="button" role="tab" aria-selected={tab === name} data-sfx="select"
                className={`btn btn-small ${tab === name ? 'active' : ''}`} onClick={() => setTab(name)}>
                {name === 'ALL' ? <Icon name="cards" /> : <UnitSigil type={UNIT_TYPES[name]} />}
                {t(`setup.deckTab.${name}`)}
                <small>{selected.filter(id => name === 'ALL' || pool.find(c => c.id === id)?.type === UNIT_TYPES[name]).length}</small>
              </button>
            ))}
          </div>
          <div className="deck-grid">
            {shown.map(c => {
              const count = selected.filter(x => x === c.id).length
              return (
              <Tile
                key={c.id}
                className="deck-card"
                selected={count > 0}
                sound={locked ? 'none' : count === maxAllowed ? 'deselect' : selected.length >= DECK_MAX ? 'error' : 'select'}
                onClick={() => {
                  if (locked) return
                  const newSelection = handleCardClick(c.id, selected)
                  if (newSelection.length > DECK_MAX) {
                    alert(t('setup.deckFull'))
                    return
                  }
                  dispatch({ type: 'SET_SELECTED_DECK_CARDS', payload: newSelection })
                }}
              >
                <img src={c.image} alt={tr(c.name)} onError={showClassArt(c.type)} />
                <div className="deck-card-info">
                  <div className="deck-name">{tr(c.name)}</div>
                  <div className="deck-stats">
                    <CardStats card={c} />
                  </div>
                  {c.effects?.length > 0 && (
                    <div className="deck-effects">
                      {c.effects.map((eff, idx) => (
                        <span key={idx} title={tr(eff.description)}><EffectIcon effect={eff.effect} /></span>
                      ))}
                    </div>
                  )}
                </div>
                {count > 0 && <div className="selected-badge">{count}</div>}
              </Tile>
              )
            })}
          </div>
        </div>

        <div className="selected-cards-panel panel">
          <h3>{t('setup.deckSelected', { count: selected.length })}</h3>
          <div className="selected-cards-list">
            {selected.length > 0 ? (
              selected.map((cardId, idx) => {
                const card = pool.find(c => c.id === cardId)
                return (
                  <div
                    key={`${cardId}-${idx}`}
                    className="selected-card-item record"
                    data-sfx={locked ? 'none' : 'deselect'}
                    onClick={() => handleSelectedCardClick(cardId)}
                  >
                    <span className="selected-card-number">{idx + 1}.</span>
                    <div className="selected-card-image">
                      {card && <img src={card.image} alt={tr(card.name)} onError={showClassArt(card.type)} />}
                    </div>
                    <div className="selected-card-info">
                      <div className="selected-card-name">{tr(card?.name) || cardId}</div>
                      <div className="selected-card-stats">
                        {card && <CardStats card={card} />}
                      </div>
                    </div>
                  </div>
                )
              })
            ) : (
              <p className="empty-selection">{t('setup.deckEmpty')}</p>
            )}
          </div>
        </div>
      </div>

      <SetupFooter
        step={step}
        ready={ready}
        missingLabel={t('setup.deckMissing', { count: DECK_MIN - selected.length })}
        confirmLabel={t(step.online ? 'setup.deckConfirm' : 'setup.deckNext')}
        confirmIcon={step.online ? 'check' : 'next'}
        onConfirm={handleNext}
      />
    </div>
  )
}
