import React, { useContext } from 'react'
import { HEROES } from '../utils/constants.js'
import { GameContext } from '../context/GameContext'
import { useLanguage } from '../context/LanguageContext'
import { gameAPI } from '../utils/api.js'
import useSetupStep from '../hooks/useSetupStep.js'
import Icon from './icons.jsx'
import { Portrait } from './PixelArt.jsx'
import SetupFooter from './SetupFooter.jsx'
import SetupHeader from './SetupHeader.jsx'
import Tile from './Tile.jsx'
import '../styles/heroes.css'

/** The first step of the setup: who the player is and the power that comes with it. */
export default function HeroSetup() {
  const { state, dispatch } = useContext(GameContext)
  const { t, tr } = useLanguage()
  const step = useSetupStep('Hero')
  const { selectedHero, challenge } = state

  const handleNext = () => {
    if (step.online) step.confirm(() => gameAPI.selectHero(state.gameId, selectedHero), t('setup.heroError'))
    else dispatch({ type: 'CONFIRM_HERO' })
  }

  return (
    <div className="hero-setup">
      <SetupHeader icon="helm" texts="setup.hero" step={step}>
        {challenge?.story && <p className="setup-note">{t('setup.heroStoryNote')}</p>}
      </SetupHeader>

      <div className="hero-grid">
        {HEROES.map(hero => {
          const selected = hero.id === selectedHero
          return (
            <Tile
              key={hero.id}
              className="hero-card"
              selected={selected}
              sound="select"
              onClick={() => { if (!step.sending) dispatch({ type: 'SET_SELECTED_HERO', payload: hero.id }) }}
            >
              <Portrait who={hero.portrait} mood={selected ? 'happy' : 'calm'} />
              <div className="hero-card-who">
                <span className="hero-card-class">{tr(hero.className)}</span>
                <h3>{tr(hero.title)}</h3>
                <p>{tr(hero.story)}</p>
                <blockquote>{tr(hero.quote)}</blockquote>
              </div>
              <div className="hero-card-power panel-flat">
                <small>{t('setup.heroPower')} · {t('setup.heroPerTurn')}</small>
                <strong><Icon name={hero.power.icon} /> {tr(hero.power.name)} <em>{hero.power.cost}<Icon name="mana" /></em></strong>
                <p>{tr(hero.power.description)}</p>
              </div>
              <div className="hero-card-power hero-card-passive panel-flat">
                <small>{t('setup.heroPassive')}</small>
                <strong><Icon name="shield" /> {tr(hero.passive.name)}</strong>
                <p>{tr(hero.passive.description)}</p>
              </div>
              {selected && <div className="selected-badge"><Icon name="check" /></div>}
            </Tile>
          )
        })}
      </div>

      <SetupFooter
        step={step}
        ready={!!selectedHero}
        missingLabel={t('setup.heroMissing')}
        confirmLabel={t(step.online ? 'setup.heroConfirm' : 'setup.heroNext')}
        confirmIcon={step.online ? 'check' : 'next'}
        onConfirm={handleNext}
      />
    </div>
  )
}
