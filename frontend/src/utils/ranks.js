/** The ranks of the queue, with the points each one starts at (as in the backend's Rank). */
export const RANKS = [
  { id: 'NEVER_LUCKY', name: 'Never Lucky', icon: 'rain', from: 0 },
  { id: 'LUCKY_NEVER', name: 'Lucky Never', icon: 'dice', from: 300 },
  { id: 'LUCKY', name: 'Lucky', icon: 'clover', from: 700 },
  { id: 'CHALLENGER', name: 'Challenger', icon: 'crown', from: 1200 },
]

export const rankOf = (points) => RANKS.filter(rank => points >= rank.from).pop()
export const rankAfter = (rank) => RANKS[RANKS.indexOf(rank) + 1]

/** Every rank but the last goes from division 5, the first, to 1. The Challenger has only the points. */
export const DIVISIONS = 5

/** All the steps of the ladder, from the lowest: { rank, division (null at the top), name, from }. */
export const STEPS = RANKS.flatMap(rank => {
  const next = rankAfter(rank)
  if (!next) return [{ rank, division: null, name: rank.name, from: rank.from }]
  const size = (next.from - rank.from) / DIVISIONS
  return Array.from({ length: DIVISIONS }, (_, i) => (
    { rank, division: DIVISIONS - i, name: `${rank.name} ${DIVISIONS - i}`, from: rank.from + size * i }
  ))
})

export const stepOf = (points) => STEPS.filter(step => points >= step.from).pop()
export const stepAfter = (step) => STEPS[STEPS.indexOf(step) + 1]
