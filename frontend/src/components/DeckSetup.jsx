import React, { useContext } from 'react'
import { CARD_OPTIONS } from '../utils/constants.js'
import { GameContext } from '../context/GameContext'
import { gameAPI } from '../utils/api.js'
import { showClassArt } from '../utils/helpers.js'
import useSetupStep from '../hooks/useSetupStep.js'
import Icon, { EffectIcon } from './icons.jsx'
import SetupFooter from './SetupFooter.jsx'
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

export default function DeckSetup() {
  const { state, dispatch } = useContext(GameContext)
  const pool = CARD_OPTIONS.P1
  const selected = state.selectedDeckCards || []
  const step = useSetupStep('Deck')
  const locked = step.confirmed || step.sending
  const maxAllowed = 3 // Max 3 copies per card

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
        'Erro ao enviar deck. Tente novamente.'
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
      <div className="setup-header">
        <h2><Icon name="cards" />Monte seu Deck</h2>
        <p className={`setup-subtitle ${selected.length === 15 ? 'deck-complete' : ''}`}>
          Escolha exatamente 15 cartas • {selected.length}/15 selecionadas
        </p>
        {step.online && (
          <p className="opponent-status">
            {step.opponentConfirmed
              ? <><Icon name="check" /> Oponente já confirmou o deck</>
              : <><Icon name="hourglass" /> Oponente ainda está escolhendo o deck</>
            }
          </p>
        )}
      </div>

      {selected.length === 15 && <div className="deck-done carved">Deck completo</div>}

      <div className="deck-setup-container">
        <div className="deck-selection-area">
          <div className="deck-grid">
            {pool.map(c => {
              const count = selected.filter(x => x === c.id).length
              return (
              <Tile
                key={c.id}
                className="deck-card"
                selected={count > 0}
                sound={locked ? 'none' : count === maxAllowed ? 'deselect' : selected.length >= 15 ? 'error' : 'select'}
                onClick={() => {
                  if (locked) return
                  const newSelection = handleCardClick(c.id, selected)
                  if (newSelection.length > 15) {
                    alert('Você não pode selecionar mais de 15 cartas!')
                    return
                  }
                  dispatch({ type: 'SET_SELECTED_DECK_CARDS', payload: newSelection })
                }}
              >
                <img src={c.image} alt={c.name} onError={showClassArt(c.type)} />
                <div className="deck-card-info">
                  <div className="deck-name">{c.name}</div>
                  <div className="deck-stats">
                    <CardStats card={c} />
                  </div>
                  {c.effects?.length > 0 && (
                    <div className="deck-effects">
                      {c.effects.map((eff, idx) => (
                        <span key={idx} title={eff.description}><EffectIcon effect={eff.effect} /></span>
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
          <h3>Cartas Selecionadas ({selected.length}/15)</h3>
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
                      {card && <img src={card.image} alt={card.name} onError={showClassArt(card.type)} />}
                    </div>
                    <div className="selected-card-info">
                      <div className="selected-card-name">{card?.name || cardId}</div>
                      <div className="selected-card-stats">
                        {card && <CardStats card={card} />}
                      </div>
                    </div>
                  </div>
                )
              })
            ) : (
              <p className="empty-selection">Nenhuma carta selecionada ainda.</p>
            )}
          </div>
        </div>
      </div>

      <SetupFooter
        step={step}
        ready={selected.length === 15}
        missingLabel={`Faltam ${15 - selected.length} cartas`}
        confirmLabel={step.online ? 'Confirmar Deck' : 'Próximo: Escolher Poderes'}
        confirmIcon={step.online ? 'check' : 'next'}
        onConfirm={handleNext}
      />
    </div>
  )
}
