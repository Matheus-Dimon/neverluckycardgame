import React, { useContext } from 'react'
import { GameContext } from '../context/GameContext'
import { useLanguage } from '../context/LanguageContext'
import Icon from '../components/icons'
import PresetCard from '../components/PresetCard'
import SurrenderButton from '../components/SurrenderButton'
import TurnTimer from '../components/TurnTimer'
import usePresets, { isReady } from '../hooks/usePresets'
import useSetupStep from '../hooks/useSetupStep'
import { gameAPI } from '../utils/api'
import { CHOSEN_POWERS } from '../utils/constants'
import { encodeBuild, loadBuild } from '../utils/talents'
import { wearDeckLook } from '../utils/deckLook'
import '../styles/presets.css'

/** Entering a game: play with a saved setup or assemble a new one. A ranked match takes only a saved one. */
export default function LoadoutChoice() {
  const { state, dispatch } = useContext(GameContext)
  const { t } = useLanguage()
  const { presets, failed, load, slots } = usePresets()
  const { online, sending, confirm } = useSetupStep('PassiveSkills')

  const { ranked } = state

  const play = async (preset) => {
    await wearDeckLook(preset) // the deck's look, before the others see the match
    // Saved when each hero brought 2 powers: the setup opens with everything chosen, to add the third
    if ((preset.heroPowers?.length || 0) < CHOSEN_POWERS) {
      dispatch({ type: 'APPLY_PRESET', payload: preset })
      dispatch({ type: 'CREATE_NEW_LOADOUT' })
    } else if (online) {
      confirm(() => gameAPI.usePreset(state.gameId, preset.slot, encodeBuild(loadBuild(preset.hero))), t('presets.sendError'))
    } else {
      dispatch({ type: 'APPLY_PRESET', payload: preset })
      dispatch({ type: 'START_GAME' })
    }
  }

  return (
    <div className="presets-page">
      <div className="setup-header">
        <h2><Icon name="swords" />{t('presets.playTitle')}</h2>
        <p className="setup-subtitle">{t(ranked ? 'presets.rankedSubtitle' : 'presets.playSubtitle')}</p>
      </div>

      {/* Ranked gives a limited time; the server counts it and chooses for whoever runs out */}
      {ranked && state.turnEndsAt && (
        <div className="deck-timer">
          <TurnTimer endsAt={state.turnEndsAt} total={state.turnSeconds} label="ranked.deckTimeLeft" mine />
          <p>{t('ranked.deckTimeNote')}</p>
        </div>
      )}

      {/* Outside ranked it never depends on the presets having loaded: playing must always be possible. */}
      {!ranked && !state.tutorialGuide && (
        <button className="btn btn-primary btn-wide new-loadout" disabled={sending} onClick={() => dispatch({ type: 'CREATE_NEW_LOADOUT' })}>
          <Icon name="cards" /> {t('presets.newLoadout')}
        </button>
      )}
      {/* Only if the decks were deleted after entering the queue: the ranked page makes one and comes back here */}
      {ranked && presets && !presets.some(isReady) && (
        <div className="note ranked-no-deck" role="alert">
          <span>{t('ranked.needDeck')}</span>
          <button className="btn btn-small btn-primary" onClick={() => dispatch({ type: 'GO_TO_RANKED' })}>{t('ranked.createDeck')}</button>
        </div>
      )}

      {failed ? (
        <p className="presets-status">
          {t('presets.loadError')}{' '}
          <button className="btn" onClick={load}>{t('common.retry')}</button>
        </p>
      ) : !presets ? (
        <p className="presets-status">{t('presets.loading')}</p>
      ) : (
        <div className="preset-grid">
          {slots.map(slot => {
            const preset = presets.find(p => p.slot === slot)
            return (
              <PresetCard key={slot} slot={slot} preset={preset}>
                {preset && (!ranked || isReady(preset)) && (
                  <button className="btn btn-small" disabled={sending} onClick={() => play(preset)}>
                    {t(sending ? 'common.sending' : (preset.heroPowers?.length || 0) < CHOSEN_POWERS ? 'presets.addPower' : 'presets.playThis')}
                  </button>
                )}
              </PresetCard>
            )
          })}
        </div>
      )}

      <div className="presets-back">
        {online ? (
          <SurrenderButton className="btn btn-small btn-danger" />
        ) : (
          <button
            className="btn"
            data-sfx="back"
            onClick={() => dispatch({ type: state.challenge ? 'GO_TO_CHALLENGE' : 'GO_TO_START_MENU' })}
          >
            <Icon name="back" /> {t('common.back')}
          </button>
        )}
      </div>
    </div>
  )
}
