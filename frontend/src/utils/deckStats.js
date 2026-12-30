/* What a deck is made of, for the deck previews: no imports, so node --test reads it. */

/** How many cards of each cost, from 1 up to `top`. */
export const manaCurve = (cards, top = 10) =>
  Array.from({ length: top }, (_, i) => ({ cost: i + 1, count: cards.filter(c => c.mana === i + 1).length }))

export const averageMana = (cards) => cards.reduce((sum, c) => sum + c.mana, 0) / (cards.length || 1)

/** Cards of each class; `types` is UNIT_TYPES (compared by name, as saved decks hold the catalog cards). */
export const typeCounts = (cards, types) =>
  Object.fromEntries(Object.entries(types).map(([key, type]) => [key, cards.filter(c => c.type?.name === type.name).length]))

/**
 * Copies that come one after the other, as one entry. Only neighbours are joined: the order of the deck
 * is the order the cards are drawn in, and moving a copy next to another would lie about it.
 */
export function deckRuns(cards) {
  const runs = []
  for (const card of cards) {
    const last = runs[runs.length - 1]
    if (last?.card.id === card.id) last.count++
    else runs.push({ card, count: 1 })
  }
  return runs
}

/**
 * The slot the gallery opens on: the last one looked at, else the first with a deck the screen can use.
 * `preferEmpty` (the tutorial, which asks for a new deck) opens on a free slot instead.
 */
export function startSlot(slots, presets, remembered, { usable = () => true, preferEmpty = false } = {}) {
  const deckIn = (slot) => presets.find(p => p.slot === slot)
  const empty = preferEmpty ? slots.find(slot => !deckIn(slot)) : undefined
  if (empty !== undefined) return empty
  const good = (slot) => !!deckIn(slot) && usable(deckIn(slot))
  if (slots.includes(remembered) && good(remembered)) return remembered
  return slots.find(good) ?? (slots.includes(remembered) ? remembered : slots[0])
}
