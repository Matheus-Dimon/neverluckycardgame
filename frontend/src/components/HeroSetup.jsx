import React, { useContext, useEffect, useState } from 'react'
import { HEROES } from '../utils/constants.js'
import { GameContext } from '../context/GameContext'
import { useLanguage } from '../context/LanguageContext'
import { gameAPI } from '../utils/api.js'
import { TALENT_POINTS, encodeBuild, loadBuilds, signaturePower, spent } from '../utils/talents.js'
import { keepTalents, syncTalents } from '../utils/talentSync.js'
import { cosmetics, skinPortrait, useCosmetics } from '../utils/cosmetics.js'
import { sfx } from '../utils/sfx.js'
import useSetupStep from '../hooks/useSetupStep.js'
import Icon from './icons.jsx'
import { AbilityIcon, Portrait } from './PixelArt.jsx'
import SetupFooter from './SetupFooter.jsx'
import SetupHeader from './SetupHeader.jsx'
import TalentTree from './TalentTree.jsx'
import Tile from './Tile.jsx'
import '../styles/heroes.css'
import '../styles/cosmetic-fx.css' // the palette of each skin on the portrait

/** The first step of the setup: who the player is and the power that comes with it. */
export default function HeroSetup() {
  const { state, dispatch } = useContext(GameContext)
  const { t, tr, language } = useLanguage()
  const step = useSetupStep('Hero')
  // The look of each hero: one skin per hero, kept in the account (the slot HERO_SKIN:<hero> of the server)
  const { catalog, owned, equipped, trials } = useCosmetics()
  const [lookError, setLookError] = useState(false)
  useEffect(() => {
    cosmetics.loadCatalog().catch(() => {})
    cosmetics.loadMine().catch(() => {}) // offline or logged out: every hero as drawn
  }, [])
  const wearable = new Set([...owned.map(o => o.itemId), ...trials.filter(x => Date.parse(x.expiresAt) > Date.now()).map(x => x.itemId)])
  const skinsOf = (heroId) => catalog.filter(item => item.type === 'HERO_SKIN' && item.hero === heroId && (wearable.has(item.id) || item.origin === 'FREE'))
  const wear = async (heroId, skinId) => {
    setLookError(false)
    try {
      if (skinId) await cosmetics.equip(skinId)
      else await cosmetics.unequip(`HERO_SKIN:${heroId}`)
      sfx.play(skinId ? 'equip' : 'deselect')
    } catch {
      setLookError(true)
    }
  }
  const { selectedHero, challenge } = state
  // The talents of each hero, from the account; the tree opens over the chosen hero
  const [saved] = useState(loadBuilds)
  // The tutorial starts from an empty tree, and keeps what is made there only for who had none
  const lesson = !!state.tutorialSetup
  const [builds, setBuilds] = useState(lesson ? {} : saved)
  const [treeOf, setTreeOf] = useState(null)
  const changeBuild = (heroId, build) => {
    if (!lesson || !spent(heroId, saved[heroId] || {})) keepTalents(heroId, build)
    setBuilds(all => ({ ...all, [heroId]: build }))
  }
  // What another device changed since this one opened the game
  useEffect(() => {
    if (!lesson) syncTalents().then(() => setBuilds(loadBuilds())).catch(() => {}) // offline: the copy of this device
  }, [lesson])
  useEffect(() => {
    if (lesson) dispatch({ type: 'TUTORIAL_NOTE', payload: { tree: !!treeOf, build: builds[selectedHero] || {} } })
  }, [lesson, treeOf, builds, selectedHero, dispatch])

  const handleNext = () => {
    if (step.online) step.confirm(() => gameAPI.selectHero(state.gameId, selectedHero, encodeBuild(builds[selectedHero])), t('setup.heroError'))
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
          const build = builds[hero.id] || {}
          const power = signaturePower(hero.id, build) || hero.power
          const skins = skinsOf(hero.id)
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
              {skins.length > 0 && (
                <div className="hero-card-skins" role="group" aria-label={t('setup.heroLook')} onKeyDown={e => e.stopPropagation()}>
                  <small>{t('setup.heroLook')}</small>
                  {[null, ...skins].map(item => (
                    <button key={item?.id || 'default'} type="button"
                      className={`btn btn-small ${(item?.id || null) === skin ? 'is-on' : ''}`}
                      aria-pressed={(item?.id || null) === skin}
                      onClick={e => { e.stopPropagation(); if ((item?.id || null) !== skin) wear(hero.id, item?.id || null) }}>
                      {item ? (item.name[language] || item.name.pt) : t('setup.heroLookDefault')}
                    </button>
                  ))}
                </div>
              )}
              <button
                type="button"
                className="btn btn-small hero-card-talents"
                disabled={step.confirmed || step.sending}
                onKeyDown={e => e.stopPropagation()}
                onClick={e => { e.stopPropagation(); dispatch({ type: 'SET_SELECTED_HERO', payload: hero.id }); setTreeOf(hero.id) }}
              >
                <Icon name="star" /> {t('talents.open')} · {t('talents.summary', { spent: spent(hero.id, build), total: TALENT_POINTS })}
              </button>
              {selected && <div className="selected-badge"><Icon name="check" /></div>}
            </Tile>
          )
        })}
      </div>

      {lookError && <p className="setup-note" role="alert">{t('setup.heroLookError')}</p>}

      {treeOf && (
        <TalentTree
          heroId={treeOf}
          build={builds[treeOf] || {}}
          onChange={build => changeBuild(treeOf, build)}
          onClose={() => setTreeOf(null)}
        />
      )}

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
