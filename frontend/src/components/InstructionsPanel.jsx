import React from 'react'
import { useLanguage } from '../context/LanguageContext'
import Icon from './icons'

export default function InstructionsPanel({ onClose }) {
  const { t } = useLanguage()

  return (
    <div className="instructions-panel side-panel panel">
      <button type="button" className="btn btn-tool panel-close" data-sfx="back" onClick={onClose} aria-label={t('gameUI.close')}><Icon name="close" /></button>
      <div className="instructions-content">
        <h3>{t('instructions.title')}</h3>

        <div className="instruction-section panel-flat">
          <h4><Icon name="hand" /> {t('instructions.sections.interface.title')}</h4>
          <ul>
            <li>{t('instructions.sections.interface.details')}</li>
          </ul>
        </div>

        <div className="instruction-section panel-flat">
          <h4><Icon name="swords" /> {t('instructions.sections.combat.title')}</h4>
          <ul>
            <li>{t('instructions.sections.combat.melee')}</li>
            <li>{t('instructions.sections.combat.ranged')}</li>
            <li>{t('instructions.sections.combat.meleeVsRanged')}</li>
            <li>{t('instructions.sections.combat.mists')}</li>
          </ul>
        </div>

        <div className="instruction-section panel-flat">
          <h4><Icon name="ward" /> {t('instructions.sections.cardEffects.title')}</h4>
          <ul>
            <li>{t('instructions.sections.cardEffects.charge')}</li>
            <li>{t('instructions.sections.cardEffects.taunt')}</li>
            <li>{t('instructions.sections.cardEffects.immuneFirstTurn')}</li>
            <li>{t('instructions.sections.cardEffects.lifesteal')}</li>
            <li>{t('instructions.sections.cardEffects.battlecry')}</li>
            <li>{t('instructions.sections.cardEffects.deathrattle')}</li>
            <li>{t('instructions.sections.cardEffects.area')}</li>
          </ul>
        </div>

        <div className="instruction-section panel-flat">
          <h4><Icon name="mana" /> {t('instructions.sections.resources.title')}</h4>
          <ul>
            <li>{t('instructions.sections.resources.manaGain')}</li>
            <li>{t('instructions.sections.resources.cardDraw')}</li>
            <li>{t('instructions.sections.resources.second')}</li>
            <li>{t('instructions.sections.resources.heroPower')}</li>
          </ul>
        </div>

        <div className="instruction-section panel-flat">
          <h4><Icon name="target" /> {t('instructions.sections.strategy.title')}</h4>
          <ul>
            <li>{t('instructions.sections.strategy.controlBoard')}</li>
            <li>{t('instructions.sections.strategy.rangedThreats')}</li>
            <li>{t('instructions.sections.strategy.clerics')}</li>
            <li>{t('instructions.sections.strategy.planAhead')}</li>
          </ul>
        </div>
      </div>
    </div>
  )
}
