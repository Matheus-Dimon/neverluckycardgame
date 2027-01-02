/* The list of a deck being made: its order is the order the cards are drawn in. Each one gives back a new list. */

/** Takes the card at `from` and puts it at `to`; the others close ranks. Out of the list, nothing changes. */
export function moveCard(list, from, to) {
  if (from === to || !(from in list) || !(to in list)) return list
  const next = [...list]
  next.splice(to, 0, ...next.splice(from, 1))
  return next
}

/** One copy less: the one at that place. */
export const dropAt = (list, at) => (at in list ? list.filter((_, i) => i !== at) : list)

/** One copy less of that card: the last of them, so that the ones drawn first stay where they are. */
export const dropOne = (list, id) => dropAt(list, list.lastIndexOf(id))

/** A name for each copy that goes with it when the order changes: the card and which of its copies it is. */
export function copyKeys(list) {
  const seen = {}
  return list.map(id => `${id}#${seen[id] = (seen[id] || 0) + 1}`)
}
