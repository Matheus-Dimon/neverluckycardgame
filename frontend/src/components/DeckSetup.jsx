import React, { useContext, useState } from 'react'
import { CARD_OPTIONS, DECK_MAX, DECK_MIN, UNIT_TYPES, healPower } from '../utils/constants.js'
import { GameContext } from '../context/GameContext'
import { useLanguage } from '../context/LanguageContext'
import { gameAPI } from '../utils/api.js'
import { cardCost, showClassArt } from '../utils/helpers.js'
import { groupCounts, hasGroup } from '../utils/effectGroups.js'
import useSetupStep from '../hooks/useSetupStep.js'
import DeckEffectFilter from './DeckEffectFilter.jsx'
import Icon, { EffectIcon, UnitSigil } from './icons.jsx'
import SetupFooter from './SetupFooter.jsx'
import SetupHeader from './SetupHeader.jsx'
import Tile from './Tile.jsx'

/**
 * The cost shown is the real one, with the passives chosen before the deck: a card that
 * Eficiência Tática makes cheaper shows its printed cost struck through. A spell has no attack or defense.
 */
function CardStats({ card, cost = card.mana, healBonus = 0 }) {
  return (
    <>
      <span className={`mana-cost${cost < card.mana ? ' mana-cost--cheaper' : ''}`}>
        <Icon name="mana" />{cost < card.mana && <s>{card.mana}</s>}{cost}
      </span>
      {card.kind === 'spell' ? null : card.healValue
        ? <span className="healing"><Icon name="cross" />{card.healValue + healBonus}</span>
        : <span className="attack"><Icon name="sword" />{card.attack || 0}</span>}
      {card.kind !== 'spell' && <span className="defense"><Icon name="shield" />{card.defense}</span>}
    </>
  )
}

// The tabs above the cards: all of them, or one class at a time
const TABS = ['ALL', 'WARRIOR', 'ARCHER', 'CLERIC', 'SPELL']
// The mana filter: every cost, or one of them
const MANA_FILTERS = ['ALL', ...new Set(CARD_OPTIONS.P1.map(c => c.mana))].sort((a, b) => a === 'ALL' ? -1 : b === 'ALL' ? 1 : a - b)

// The effects the cards of the pool have, with how many cards have each
const EFFECT_CHOICES = groupCounts(CARD_OPTIONS.P1)

// Cheapest first (or dearest first), then by name, so the grid reads as a mana curve
const byMana = (direction) => (a, b) => direction * (a.mana - b.mana) || a.name.localeCompare(b.name)

export default function DeckSetup() {
  const { state, dispatch } = useContext(GameContext)
  const { t, tr } = useLanguage()
  const pool = CARD_OPTIONS.P1
  const [tab, setTab] = useState('ALL')
  const [mana, setMana] = useState('ALL')
  const [effect, setEffect] = useState('ALL')
  const filtered = tab !== 'ALL' || mana !== 'ALL' || effect !== 'ALL'
  const clearFilters = () => {
    setTab('ALL')
    setMana('ALL')
    setEffect('ALL')
  }
  const [ascending, setAscending] = useState(true)
  const shown = pool
    .filter(c => tab === 'ALL' || c.type === UNIT_TYPES[tab])
    .filter(c => mana === 'ALL' || c.mana === mana)
    .filter(c => effect === 'ALL' || hasGroup(c, effect))
    .sort(byMana(ascending ? 1 : -1))
  const selected = state.selectedDeckCards || []
  const cures = healPower({ hero: state.selectedHero })
  const costOf = (card) => cardCost({ passiveSkills: state.selectedPassiveSkills }, card)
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

  // The order of the deck is the order the cards are drawn in: this puts the cheapest first
  const sortDeckByMana = () => {
    if (locked) return
    const manaOf = id => pool.find(c => c.id === id)?.mana ?? 0
    const sorted = selected.map((id, i) => ({ id, i }))
      .sort((a, b) => manaOf(a.id) - manaOf(b.id) || a.i - b.i)
      .map(x => x.id)
    dispatch({ type: 'SET_SELECTED_DECK_CARDS', payload: sorted })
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
          <div className="deck-mana-filter" role="group" aria-label={t('setup.deckManaLabel')}>
            <span className="deck-mana-label"><Icon name="mana" />{t('setup.deckManaLabel')}</span>
            {MANA_FILTERS.map(cost => (
              <button key={cost} type="button" aria-pressed={mana === cost} data-sfx="select"
                className={`btn btn-small ${mana === cost ? 'active' : ''}`} onClick={() => setMana(cost)}>
                {cost === 'ALL' ? t('setup.deckManaAll') : cost}
              </button>
            ))}
            <button type="button" className="btn btn-small deck-mana-order" data-sfx="select"
              onClick={() => setAscending(a => !a)}>
              {t(ascending ? 'setup.deckManaUp' : 'setup.deckManaDown')}
            </button>
          </div>
          <DeckEffectFilter choices={EFFECT_CHOICES} value={effect} onChange={setEffect}>
            {filtered && (
              <button type="button" className="btn btn-small" data-sfx="deselect" onClick={clearFilters}>
                {t('setup.deckFilterClear')}
              </button>
            )}
          </DeckEffectFilter>
          <div className="deck-grid">
            {shown.length === 0 && <p className="empty-selection">{t('setup.deckManaNone')}</p>}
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
                    <CardStats card={c} cost={costOf(c)} healBonus={cures} />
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
          {selected.length > 1 && (
            <button type="button" className="btn btn-small deck-sort-button" data-sfx={locked ? 'none' : 'select'}
              disabled={locked} onClick={sortDeckByMana} title={t('setup.deckSortHint')}>
              <Icon name="mana" />{t('setup.deckSort')}
            </button>
          )}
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
                        {card && <CardStats card={card} cost={costOf(card)} healBonus={cures} />}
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
