/** The ranks of the queue, with the points each one starts at (as in the backend's Rank). */
export const RANKS = [
  { id: 'NEVER_LUCKY', name: 'Never Lucky', icon: 'rain', from: 0 },
  { id: 'LUCKY_NEVER', name: 'Lucky Never', icon: 'dice', from: 300 },
  { id: 'LUCKY', name: 'Lucky', icon: 'clover', from: 700 },
  { id: 'CHALLENGER', name: 'Challenger', icon: 'crown', from: 1200 },
]

export const rankOf = (points) => RANKS.filter(rank => points >= rank.from).pop()
export const rankAfter = (rank) => RANKS[RANKS.indexOf(rank) + 1]
