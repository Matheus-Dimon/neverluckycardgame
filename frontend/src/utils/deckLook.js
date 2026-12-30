import { presetsAPI } from './api.js'
import { cosmetics } from './cosmetics.js'

/*
 * The look kept with a saved deck: the skin and weapon of the deck's hero and what is worn in every match.
 * The server keeps only what the account owns (PresetService.keptLook) and puts it on when the deck
 * is played (PresetService.wear). Emotes are not part of it: all of them are always at hand.
 */
export const LOOK_TYPES = ['CARD_FRAME', 'BOARD', 'TITLE', 'BADGE', 'VICTORY_ANIMATION']
export const lookPlaces = (heroId) => [`HERO_SKIN:${heroId}`, `HERO_WEAPON:${heroId}`, ...LOOK_TYPES]

/**
 * A look as it is saved, "SLOT=item", from the items by place. The hero's own weapon is said out loud
 * ("HERO_WEAPON:MAGE="): a deck that says nothing of it was saved before the giant ones, and leaves the
 * one worn alone.
 */
export const savedLook = (items = {}, heroId) =>
  lookPlaces(heroId).filter(place => items[place] || place.startsWith('HERO_WEAPON:')).map(place => `${place}=${items[place] || ''}`)

/** What is worn now, in the places of a deck with this hero. */
export const currentLook = (equipped, heroId) => savedLook(equipped, heroId)

/** The items of a saved look, by place. */
export const lookItems = (looks) => Object.fromEntries((looks || []).map(entry => entry.split('=')))

/** Puts on the deck's look before a match. Never stops the match: offline, it is played as it is worn. */
export async function wearDeckLook(preset) {
  if (!preset?.looks || !preset.slot) return
  try {
    const equipped = await presetsAPI.wear(preset.slot)
    if (equipped) cosmetics.loadMine().catch(() => {})
  } catch (error) {
    console.error('Failed to wear the look of the deck:', error)
  }
}
