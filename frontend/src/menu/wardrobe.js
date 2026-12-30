import { HEROES } from '../utils/constants.js'

/** What each hero of the menu wears, by portrait: { guerreiro: { skin, weapon }, ... }. Chosen in the editing of a deck. */
export const looksOf = (equipped = {}) => Object.fromEntries(HEROES.map(({ id, portrait }) => [portrait, {
  skin: equipped[`HERO_SKIN:${id}`] || null, weapon: equipped[`HERO_WEAPON:${id}`] || null,
}]))
