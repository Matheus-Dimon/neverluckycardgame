import React, { useContext, useEffect } from 'react'
import { useLanguage } from '../context/LanguageContext'
import { GameContext } from '../context/GameContext.jsx'
import { isSpell, spellTarget } from '../utils/cards.js'
import { spellPower } from '../utils/helpers.js'
import { healPower } from '../utils/constants.js'
import { unitsOf, strongest } from '../utils/rules.js'
import { presenter } from '../choreography/presenter.js'
import FloatingInfo from './FloatingInfo'
import Icon, { EffectIcon } from './icons'

// The spell effects that grow with spell power (as castSpell in GameContext and MatchRules.castSpell)
const POWERED = new Set(['SPELL_DAMAGE', 'SPELL_STRIKE', 'SPELL_DAMAGE_ALL', 'SPELL_DAMAGE_RANGED', 'SPELL_DAMAGE_MELEE', 'SPELL_DAMAGE_EVERYONE', 'SPELL_FACE', 'SPELL_DRAIN', 'SPELL_FREEZE'])
// The effects that heal, which the priestess's passive adds to (healPower)
const CURES = new Set(['HEAL_TARGET', 'HEAL_ALL_ALLIES', 'DEATH_HEAL', 'TURN_HEAL_ALL', 'SPELL_HEAL', 'SPELL_HEAL_ALL', 'SPELL_DRAIN', 'DRAIN_ENEMY_HERO'])

/** Whose card it is in the match on screen, if it is in one: 'player1', 'player2' or null. */
function ownerOf(state, card) {
  if (!state?.player1 || !card?.id) return null
  return ['player1', 'player2'].find(key => {
    const player = state[key]
    return (player.hand || []).some(c => c.id === card.id) || unitsOf(player).some(c => c.id === card.id)
  }) || null
}

/** Who a unit's last words would hit if it died now: the enemy unit with the least life, or the hero. */
function lastWordsTarget(state, owner) {
  const enemies = unitsOf(state[owner === 'player1' ? 'player2' : 'player1'])
  return enemies.length ? enemies.reduce((min, c) => c.defense < min.defense ? c : min, enemies[0]) : null
}

/** onVictim: told who the last words would hit (an id, or null), for a field that has no cards on the page (engine/Battlefield.jsx). */
export default function CardTooltip({ card, anchor, onVictim }) {
  const { t, tr } = useLanguage()
  const state = useContext(GameContext)?.state
  const spell = isSpell(card)
  const owner = ownerOf(state, card)
  const bonus = spell && owner ? spellPower(state[owner]) : 0
  const grace = owner ? healPower(state[owner]) : 0
  const aim = spell ? spellTarget(card) || 'none' : null

  // A unit with last words on the field: who they would hit, marked on the board as well
  const onField = owner && !spell && unitsOf(state[owner]).some(c => c.id === card.id)
  const speaks = onField && card.effects?.some(e => e?.effect === 'DAMAGE_TARGET_ENEMY')
  // A card still in the hand that strikes the strongest enemy as it arrives: who that is now
  const strikes = owner && !onField && card.effects?.some(e => e?.effect === 'STRIKE_STRONGEST' || e?.effect === 'DESTROY_STRONGEST')
  const victim = speaks ? lastWordsTarget(state, owner) : strikes ? strongest(state[owner === 'player1' ? 'player2' : 'player1']) : null
  useEffect(() => {
    if (!victim) return
    const mark = onVictim || presenter.current?.mark
    if (mark) { mark(victim.id); return () => mark(null) }
    const el = document.querySelector(`.card-field[data-card-id="${victim.id}"]`)
    el?.classList.add('lastwords-target')
    return () => el?.classList.remove('lastwords-target')
  }, [victim?.id])

  return (
    <FloatingInfo anchor={anchor}>
      <strong>{tr(card.name)}</strong>
      <div className="floating-info-stats">
        <Icon name="mana" />{card.mana}
        {card.printedMana != null && card.printedMana !== card.mana && <s className="floating-info-was">{card.printedMana}</s>}
        {!spell && <>
          <Icon name={card.healValue ? 'cross' : 'sword'} />{card.healValue ? card.healValue + grace : card.attack}
          <Icon name="shield" />{card.defense}
        </>}
      </div>
      <div>{spell ? tr(card.type.name) : `${tr(card.type.name)} · ${t(`lanes.${card.type.lane}`).toLowerCase()}`}</div>
      {aim && <div className="floating-info-aim">{t(`gameUI.aim.${aim}`)}</div>}
      {card.effects?.filter(Boolean).map((effect, index) => (
        <div key={index}>
          <EffectIcon effect={effect.effect} /> {tr(effect.description)}
          {grace > 0 && CURES.has(effect.effect) && <div className="floating-info-bonus">{t('gameUI.healBonus', { bonus: grace })}</div>}
          {bonus > 0 && POWERED.has(effect.effect) && (
            <div className="floating-info-bonus">{t('gameUI.spellBonus', { base: effect.value, bonus, total: effect.value + bonus })}</div>
          )}
        </div>
      ))}
      {speaks && <em>{victim ? t('gameUI.lastWordsNow', { name: tr(victim.name), life: victim.defense }) : t('gameUI.lastWordsHero')}</em>}
      {card.flavor && <div className="floating-info-flavor">{tr(card.flavor)}</div>}
    </FloatingInfo>
  )
}
