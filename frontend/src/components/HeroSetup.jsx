import React, { useContext, useEffect } from 'react'
import { HEROES } from '../utils/constants.js'
import { GameContext } from '../context/GameContext'
import { useLanguage } from '../context/LanguageContext'
import { gameAPI } from '../utils/api.js'
import { defaultBuild, encodeBuild, signaturePower } from '../utils/talents.js'
import { cosmetics, skinPortrait, useCosmetics } from '../utils/cosmetics.js'
import useSetupStep from '../hooks/useSetupStep.js'
import Icon from './icons.jsx'
import { AbilityIcon, Portrait } from './PixelArt.jsx'
import SetupFooter from './SetupFooter.jsx'
import SetupHeader from './SetupHeader.jsx'
import Tile from './Tile.jsx'
import '../styles/heroes.css'
import '../styles/cosmetic-fx.css' // the palette of each skin on the portrait

/** The first step of the setup: who the player is and the power that comes with it. */
export default function HeroSetup() {
  const { state, dispatch } = useContext(GameContext)
  const { t, tr } = useLanguage()
  const step = useSetupStep('Hero')
  // The look worn now, only shown: it is chosen in the editing of a deck (DeckLookPicker)
  const { equipped } = useCosmetics()
  useEffect(() => {
    cosmetics.loadCatalog().catch(() => {})
    cosmetics.loadMine().catch(() => {}) // offline or logged out: every hero as drawn
  }, [])
  const { selectedHero, selectedTalents, challenge, presetEdit } = state
  // The tree decides which power the hero brings. Here it is only shown: a deck being edited has its own, chosen
  // on the next screen (TalentSetup); a setup made on the spot is played with the hero's ready one
  const buildOf = (heroId) => (!presetEdit ? defaultBuild(heroId) : heroId === selectedHero ? selectedTalents || {} : {})

  const handleNext = () => {
    if (step.online) step.confirm(() => gameAPI.selectHero(state.gameId, selectedHero, encodeBuild(buildOf(selectedHero))), t('setup.heroError'))
    else dispatch({ type: 'CONFIRM_HERO' })
  }

  return (
    <div className="hero-setup">
      <SetupHeader icon="helm" texts="setup.hero" step={step}>
        {challenge?.story && <p className="setup-note">{t('setup.heroStoryNote')}</p>}
        {!presetEdit && <p className="setup-note">{t('setup.heroTalentsNote')}</p>}
      </SetupHeader>

      <div className="hero-grid">
        {HEROES.map(hero => {
          const selected = hero.id === selectedHero
          const power = signaturePower(hero.id, buildOf(hero.id)) || hero.power
          const skin = equipped[`HERO_SKIN:${hero.id}`] || null
          return (
            <Tile
              key={hero.id}
              className="hero-card"
              selected={selected}
              sound="select"
              onClick={() => { if (!step.sending) dispatch({ type: 'SET_SELECTED_HERO', payload: hero.id }) }}
            >
              <span className="hero-card-look" data-skin={skin || undefined}>
                <Portrait who={skinPortrait(skin, hero.portrait)} mood={selected ? 'happy' : 'calm'} />
              </span>
              <div className="hero-card-who">
                <span className="hero-card-class">{tr(hero.className)}</span>
                <h3>{tr(hero.title)}</h3>
                <p>{tr(hero.story)}</p>
                <blockquote>{tr(hero.quote)}</blockquote>
              </div>
              <div className="hero-card-power panel-flat">
                <small>{t('setup.heroPower')} · {t('setup.heroPerTurn')}</small>
                <strong><AbilityIcon of={power} /> {tr(power.name)} <em>{power.cost}<Icon name="mana" /></em></strong>
                <p>{tr(power.description)}</p>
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
        confirmLabel={t(step.online ? 'setup.heroConfirm' : presetEdit ? 'setup.heroNextTalents' : 'setup.heroNext')}
        confirmIcon={step.online ? 'check' : 'next'}
        onConfirm={handleNext}
      />
    </div>
  )
}
